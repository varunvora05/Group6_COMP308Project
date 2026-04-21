const { GoogleGenerativeAI } = require("@google/generative-ai");
const { Annotation, END, START, StateGraph } = require("@langchain/langgraph");

const Issue = require("../models/Issue");
const { normalizeIssue } = require("./issueService");

const AssistantGraphState = Annotation.Root({
  question: Annotation(),
  issueContext: Annotation(),
  focus: Annotation(),
  prompt: Annotation(),
  fallback: Annotation(),
  answer: Annotation(),
  diagnosticMessage: Annotation(),
  suggestedActions: Annotation(),
  citedIssueIds: Annotation()
});

const assistantGraph = new StateGraph(AssistantGraphState)
  .addNode("detect_focus", (state) => {
    const question = state.question.toLowerCase();
    let focus = "general";

    if (/urgent|safety|hazard|danger|injury|emergency/.test(question)) {
      focus = "safety";
    } else if (/trend|pattern|cluster|heat|hotspot|analytics/.test(question)) {
      focus = "analytics";
    } else if (/resolved|open|status|progress|backlog/.test(question)) {
      focus = "operations";
    }

    return { focus };
  })
  .addNode("build_prompt", (state) => {
    const specializedCapability =
      state.focus === "safety"
        ? "Prioritize safety alerts and recommend immediate municipal response steps."
        : "Highlight trends, backlog insights, and practical staff follow-up actions.";

    return {
      prompt: `
You are the CivicCase municipal assistant built with LangGraph and Gemini.
Return strict JSON with keys: answer, suggestedActions, citedIssueIds.
The assistant must answer resident and staff questions about open issues, resolved issues, trends, and safety alerts.
Specialized capability: ${specializedCapability}

User question: ${state.question}

Issue context:
${state.issueContext}
`
    };
  })
  .addNode("generate_answer", async (state) => {
    const response = await generateStructuredResponse(state.prompt, state.fallback);
    const diagnosticMessage = response._diagnosticMessage || "";
    return {
      answer: diagnosticMessage
        ? `${response.answer || state.fallback.answer} ${diagnosticMessage}`.trim()
        : response.answer || state.fallback.answer,
      diagnosticMessage,
      suggestedActions: Array.isArray(response.suggestedActions)
        ? response.suggestedActions
        : state.fallback.suggestedActions,
      citedIssueIds: Array.isArray(response.citedIssueIds)
        ? response.citedIssueIds
        : state.fallback.citedIssueIds
    };
  })
  .addEdge(START, "detect_focus")
  .addEdge("detect_focus", "build_prompt")
  .addEdge("build_prompt", "generate_answer")
  .addEdge("generate_answer", END)
  .compile();

function getModel() {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }

    try {
      return JSON.parse(match[0]);
    } catch (innerError) {
      return null;
    }
  }
}

function getGeminiDiagnosticMessage(error) {
  const message = error?.message || String(error || "");

  if (message.includes("API_KEY_SERVICE_BLOCKED")) {
    return "The configured Gemini API key is blocked from calling the Generative Language API. Enable that API for the key's Google project or use a different Gemini-enabled key.";
  }

  if (message.includes("403 Forbidden")) {
    return "Gemini rejected the current request with a 403 permission error. Check API key restrictions and API enablement in Google Cloud.";
  }

  if (message.includes("429")) {
    return "Gemini rate limits were hit. Try again in a moment or use a different key/project quota.";
  }

  if (message.includes("401") || message.toLowerCase().includes("api key")) {
    return "Gemini authentication failed. Verify the API key in backend/.env.";
  }

  return "Gemini is currently unavailable. Check the backend logs and the configured API key/project settings.";
}

function heuristicClassification(issue) {
  const text = `${issue.title} ${issue.description}`.toLowerCase();

  if (text.includes("flood") || text.includes("drain")) {
    return {
      category: "Flooding",
      priority: "HIGH",
      alertLevel: "WATCH",
      summary: "Possible drainage or flooding issue affecting the area.",
      suggestedAction: "Send public works staff to inspect drainage and road access.",
      tags: ["water", "drainage"]
    };
  }

  if (text.includes("light") || text.includes("streetlight")) {
    return {
      category: "Lighting",
      priority: "MEDIUM",
      alertLevel: "NORMAL",
      summary: "Likely streetlight or public lighting outage.",
      suggestedAction: "Route to electrical maintenance for inspection and replacement.",
      tags: ["lighting", "visibility"]
    };
  }

  if (text.includes("pothole") || text.includes("road")) {
    return {
      category: "Road Maintenance",
      priority: "MEDIUM",
      alertLevel: "WATCH",
      summary: "Road surface issue that may worsen traffic safety.",
      suggestedAction: "Add to road repair queue and inspect roadway damage.",
      tags: ["roads", "repair"]
    };
  }

  return {
    category: "General",
    priority: "LOW",
    alertLevel: "NORMAL",
    summary: "General municipal issue requiring triage.",
    suggestedAction: "Assign to the appropriate department after manual review.",
    tags: ["general"]
  };
}

function clampSentimentScore(score) {
  return Math.max(-1, Math.min(1, Number(score || 0)));
}

function toSentimentLabel(score) {
  if (score >= 0.35) {
    return "POSITIVE";
  }

  if (score <= -0.35) {
    return "NEGATIVE";
  }

  if (Math.abs(score) >= 0.15) {
    return "MIXED";
  }

  return "NEUTRAL";
}

function buildHeuristicCommunityInsights(issue) {
  const comments = issue.comments || [];
  const volunteers = issue.volunteers || [];
  const upvotes = issue.upvotes || [];
  const combinedText = comments.map((entry) => entry.message || "").join(" ").toLowerCase();

  const positiveKeywords = ["thanks", "help", "support", "appreciate", "resolved", "great"];
  const negativeKeywords = ["angry", "unsafe", "frustrated", "ignored", "bad", "danger", "urgent"];

  let score = 0;
  for (const keyword of positiveKeywords) {
    if (combinedText.includes(keyword)) {
      score += 0.2;
    }
  }
  for (const keyword of negativeKeywords) {
    if (combinedText.includes(keyword)) {
      score -= 0.2;
    }
  }

  if (upvotes.length >= 3) {
    score -= 0.1;
  }

  if (volunteers.length > 0) {
    score += 0.15;
  }

  const normalizedScore = clampSentimentScore(score);
  const sentimentLabel = toSentimentLabel(normalizedScore);

  const summaryParts = [];
  if (comments.length > 0) {
    summaryParts.push(`${comments.length} community comments have been added to this issue.`);
  } else {
    summaryParts.push("No activist comments have been added yet.");
  }
  if (upvotes.length > 0) {
    summaryParts.push(`${upvotes.length} activists have upvoted the issue for visibility.`);
  }
  if (volunteers.length > 0) {
    summaryParts.push(`${volunteers.length} volunteers have offered support.`);
  } else {
    summaryParts.push("No volunteers have signed up yet.");
  }

  return {
    discussionSummary: summaryParts.join(" "),
    communitySentiment: sentimentLabel,
    communitySentimentScore: normalizedScore
  };
}

function buildDeterministicAssistantFallback(question, issues) {
  const normalizedQuestion = question.toLowerCase();
  const urgentIssues = issues.filter((issue) => issue.alertLevel === "URGENT");
  const openIssues = issues.filter((issue) => issue.status !== "RESOLVED");
  const resolvedIssues = issues.filter((issue) => issue.status === "RESOLVED");

  if (urgentIssues.length > 0 && /urgent|safety|hazard|danger|emergency/.test(normalizedQuestion)) {
    const topUrgent = urgentIssues.slice(0, 3);
    return {
      answer: `There are ${urgentIssues.length} urgent safety-related issues right now. Highest priority items include ${topUrgent.map((issue) => `"${issue.title}" in ${issue.location}`).join(", ")}.`,
      suggestedActions: [
        "Assign or escalate urgent issues first.",
        "Review alertLevel and status updates for the cited issues.",
        "Coordinate staff or activist follow-up in affected neighborhoods."
      ],
      citedIssueIds: topUrgent.map((issue) => issue._id.toString())
    };
  }

  if (/trend|pattern|cluster|heat|hotspot|analytics/.test(normalizedQuestion)) {
    const categoryCounts = new Map();
    for (const issue of issues) {
      categoryCounts.set(issue.category || "General", (categoryCounts.get(issue.category || "General") || 0) + 1);
    }
    const [topCategory, topCount] =
      Array.from(categoryCounts.entries()).sort((left, right) => right[1] - left[1])[0] || ["General", 0];

    return {
      answer: `Current trends show ${openIssues.length} open issues and ${resolvedIssues.length} resolved issues. The strongest category pattern in the recent queue is ${topCategory} with ${topCount} reports.`,
      suggestedActions: [
        "Review dashboard hotspots for area clustering.",
        "Use AI triage on uncategorized or newly reported items.",
        "Track backlog metrics for unassigned and aging issues."
      ],
      citedIssueIds: issues.slice(0, 3).map((issue) => issue._id.toString())
    };
  }

  if (/resolved|open|status|progress|backlog/.test(normalizedQuestion)) {
    return {
      answer: `The current queue has ${openIssues.length} open issues and ${resolvedIssues.length} resolved issues. ${urgentIssues.length} issues are flagged as urgent.`,
      suggestedActions: [
        "Review the issue board for assignments and status history.",
        "Use dashboard summary to monitor backlog and average resolution time.",
        "Prioritize unassigned urgent issues first."
      ],
      citedIssueIds: issues.slice(0, 3).map((issue) => issue._id.toString())
    };
  }

  return {
    answer: `I could not reach Gemini right now, but the live dashboard still shows ${openIssues.length} open issues, ${resolvedIssues.length} resolved issues, and ${urgentIssues.length} urgent alerts.`,
    suggestedActions: [
      "Open dashboard summary for current metrics.",
      "Check urgent alerts for the highest-risk issues.",
      "Use the issue board filters to review open or resolved cases."
    ],
    citedIssueIds: issues.slice(0, 3).map((issue) => issue._id.toString())
  };
}

async function generateStructuredResponse(prompt, fallback) {
  const model = getModel();
  if (!model) {
    return {
      ...fallback,
      _diagnosticMessage: "No Gemini API key is configured in backend/.env."
    };
  }

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return safeJsonParse(text) || fallback;
  } catch (error) {
    const diagnosticMessage = getGeminiDiagnosticMessage(error);
    console.error("Gemini request failed:", error?.message || error);
    return {
      ...fallback,
      _diagnosticMessage: diagnosticMessage
    };
  }
}

async function classifyIssue(issueId) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const fallback = heuristicClassification(issue);
  const prompt = `
You are classifying a civic issue report for a municipality.
Return strict JSON with keys:
category, priority, alertLevel, summary, suggestedAction, tags.

Issue title: ${issue.title}
Issue description: ${issue.description}
Location: ${issue.location}
Neighborhood: ${issue.neighborhood || "Unknown"}
`;

  const classification = await generateStructuredResponse(prompt, fallback);

  issue.category = classification.category || fallback.category;
  issue.priority = classification.priority || fallback.priority;
  issue.alertLevel = classification.alertLevel || fallback.alertLevel;
  issue.aiSummary = classification.summary || fallback.summary;
  issue.aiSuggestedAction = classification.suggestedAction || fallback.suggestedAction;
  issue.tags = Array.isArray(classification.tags) ? classification.tags : fallback.tags;
  await issue.save();

  return normalizeIssue(issue);
}

async function summarizeIssue(issueId) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const fallbackSummary = `Issue "${issue.title}" is currently ${issue.status} in ${issue.location}.`;
  const prompt = `
Summarize this municipal issue in 1-2 concise sentences for staff.
Return strict JSON with keys: summary, suggestedAction.

Title: ${issue.title}
Description: ${issue.description}
Current status: ${issue.status}
Location: ${issue.location}
Category: ${issue.category || "Unknown"}
`;

  const response = await generateStructuredResponse(prompt, {
    summary: fallbackSummary,
    suggestedAction: issue.aiSuggestedAction || "Review and assign the issue to the appropriate team."
  });

  issue.aiSummary = response.summary || fallbackSummary;
  issue.aiSuggestedAction =
    response.suggestedAction || "Review and assign the issue to the appropriate team.";
  await issue.save();

  return normalizeIssue(issue);
}

async function analyzeCommunityInsights(issueId) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const fallback = buildHeuristicCommunityInsights(issue);
  const prompt = `
You are analyzing community engagement around a municipal issue.
Return strict JSON with keys:
discussionSummary, communitySentiment, communitySentimentScore.
communitySentiment must be one of NEGATIVE, MIXED, POSITIVE, NEUTRAL.
communitySentimentScore must be between -1 and 1.

Issue title: ${issue.title}
Issue status: ${issue.status}
Comments:
${(issue.comments || []).map((entry) => `- ${entry.userName}: ${entry.message}`).join("\n") || "No comments"}
Volunteer notes:
${(issue.volunteers || []).map((entry) => `- ${entry.userName}: ${entry.note || "General support"}`).join("\n") || "No volunteers"}
Upvote count: ${(issue.upvotes || []).length}
`;

  const response = await generateStructuredResponse(prompt, fallback);

  issue.discussionSummary = response.discussionSummary || fallback.discussionSummary;
  issue.communitySentiment = ["NEGATIVE", "MIXED", "POSITIVE", "NEUTRAL"].includes(response.communitySentiment)
    ? response.communitySentiment
    : fallback.communitySentiment;
  issue.communitySentimentScore = clampSentimentScore(
    response.communitySentimentScore ?? fallback.communitySentimentScore
  );
  await issue.save();

  return normalizeIssue(issue);
}

function normalizeSeverity(value) {
  const candidate = String(value || "MEDIUM").toUpperCase();

  if (["LOW", "MEDIUM", "HIGH"].includes(candidate)) {
    return candidate;
  }

  return "MEDIUM";
}

function buildBacklogMetrics(issues) {
  const activeIssues = issues.filter((issue) => issue.status !== "RESOLVED");
  const agingThresholdMs = 72 * 60 * 60 * 1000;
  const now = Date.now();

  const unassignedCount = activeIssues.filter((issue) => !issue.assignedToId).length;
  const triageNeededCount = activeIssues.filter(
    (issue) => !issue.aiSummary || !issue.aiSuggestedAction
  ).length;
  const escalatedCount = activeIssues.filter((issue) => issue.status === "ESCALATED").length;
  const agingCount = activeIssues.filter((issue) => {
    if (!issue.createdAt) {
      return false;
    }

    return now - issue.createdAt.getTime() >= agingThresholdMs;
  }).length;

  return [
    {
      label: "Unassigned backlog",
      count: unassignedCount,
      detail: "Open issues without a named staff owner."
    },
    {
      label: "Needs AI triage",
      count: triageNeededCount,
      detail: "Active issues still missing AI summary or suggested action."
    },
    {
      label: "Escalated queue",
      count: escalatedCount,
      detail: "Cases already escalated for higher-priority follow-up."
    },
    {
      label: "Aging backlog",
      count: agingCount,
      detail: "Active issues older than 72 hours."
    }
  ];
}

function buildFallbackTrendSignals({
  topCategories,
  hotspots,
  openIssues,
  resolvedIssues,
  urgentIssues,
  backlogMetrics
}) {
  const signals = [];
  const largestCategory = topCategories[0];
  const hottestSpot = hotspots[0];
  const unassignedMetric = backlogMetrics.find((metric) => metric.label === "Unassigned backlog");
  const triageMetric = backlogMetrics.find((metric) => metric.label === "Needs AI triage");

  if (largestCategory) {
    signals.push({
      title: `${largestCategory.label} is leading the queue`,
      description: `${largestCategory.count} reports are concentrated in this category, making it the clearest backlog trend right now.`,
      severity: openIssues > resolvedIssues ? "HIGH" : "MEDIUM",
      relatedLabel: largestCategory.label
    });
  }

  if (hottestSpot) {
    signals.push({
      title: `${hottestSpot.label} is the current hotspot`,
      description: `${hottestSpot.count} reports are clustered in this area, suggesting a neighborhood-level service pattern worth monitoring.`,
      severity: hottestSpot.count >= 3 ? "HIGH" : "MEDIUM",
      relatedLabel: hottestSpot.label
    });
  }

  if (urgentIssues > 0) {
    signals.push({
      title: "Urgent queue needs active monitoring",
      description: `${urgentIssues} issues are flagged as urgent, so response coordination and field updates should stay tight.`,
      severity: urgentIssues >= 3 ? "HIGH" : "MEDIUM",
      relatedLabel: "Urgent alerts"
    });
  }

  if (unassignedMetric?.count) {
    signals.push({
      title: "Assignment gaps are slowing response",
      description: `${unassignedMetric.count} active issues are still waiting for a named owner, which can increase backlog drift.`,
      severity: unassignedMetric.count >= 3 ? "HIGH" : "MEDIUM",
      relatedLabel: unassignedMetric.label
    });
  }

  if (triageMetric?.count) {
    signals.push({
      title: "AI triage coverage can be improved",
      description: `${triageMetric.count} active issues do not yet have a refreshed AI summary or suggested action.`,
      severity: triageMetric.count >= 4 ? "MEDIUM" : "LOW",
      relatedLabel: triageMetric.label
    });
  }

  if (signals.length === 0) {
    signals.push({
      title: "Trend activity is stable",
      description: "The current queue does not show a strong backlog or hotspot signal yet.",
      severity: "LOW",
      relatedLabel: null
    });
  }

  return signals.slice(0, 4);
}

async function detectTrendSignals(snapshot) {
  const fallbackSignals = buildFallbackTrendSignals(snapshot);
  const prompt = `
You are reviewing a municipal issue dashboard snapshot.
Return strict JSON with key signals.
signals must be an array of up to 4 objects with keys:
title, description, severity, relatedLabel.
severity must be LOW, MEDIUM, or HIGH.

Dashboard snapshot:
${JSON.stringify(snapshot, null, 2)}
`;

  const response = await generateStructuredResponse(prompt, { signals: fallbackSignals });
  const rawSignals = Array.isArray(response.signals) ? response.signals : fallbackSignals;

  return rawSignals
    .filter((signal) => signal?.title && signal?.description)
    .map((signal) => ({
      title: signal.title,
      description: signal.description,
      severity: normalizeSeverity(signal.severity),
      relatedLabel: signal.relatedLabel || null
    }))
    .slice(0, 4);
}

async function getDashboardSummary() {
  const issues = await Issue.find().sort({ createdAt: -1 });

  const countsByCategory = new Map();
  const countsByStatus = new Map();
  let openIssues = 0;
  let resolvedIssues = 0;
  let urgentIssues = 0;
  let totalResolutionHours = 0;
  let resolvedWithDuration = 0;

  for (const issue of issues) {
    countsByCategory.set(issue.category, (countsByCategory.get(issue.category) || 0) + 1);
    countsByStatus.set(issue.status, (countsByStatus.get(issue.status) || 0) + 1);

    if (issue.status !== "RESOLVED") {
      openIssues += 1;
    }

    if (issue.status === "RESOLVED") {
      resolvedIssues += 1;
      if (issue.resolvedAt && issue.createdAt) {
        totalResolutionHours += (issue.resolvedAt.getTime() - issue.createdAt.getTime()) / 36e5;
        resolvedWithDuration += 1;
      }
    }

    if (issue.alertLevel === "URGENT") {
      urgentIssues += 1;
    }
  }

  const topCategories = Array.from(countsByCategory.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }));

  const statusBreakdown = Array.from(countsByStatus.entries()).map(([label, count]) => ({
    label,
    count
  }));

  const hotspots = Array.from(
    issues.reduce((accumulator, issue) => {
      const hotspotKey = issue.neighborhood || issue.location || "Unknown";
      const existing = accumulator.get(hotspotKey) || {
        label: hotspotKey,
        count: 0,
        latitude: issue.latitude ?? null,
        longitude: issue.longitude ?? null
      };

      existing.count += 1;
      if (existing.latitude === null && issue.latitude !== undefined) {
        existing.latitude = issue.latitude;
      }
      if (existing.longitude === null && issue.longitude !== undefined) {
        existing.longitude = issue.longitude;
      }

      accumulator.set(hotspotKey, existing);
      return accumulator;
    }, new Map()).values()
  )
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const backlogMetrics = buildBacklogMetrics(issues);
  const trendSignals = await detectTrendSignals({
    topCategories,
    hotspots,
    openIssues,
    resolvedIssues,
    urgentIssues,
    backlogMetrics
  });

  const trendSummary =
    topCategories.length > 0
      ? `Most reported issue type is ${topCategories[0].label} with ${topCategories[0].count} reports.`
      : "No issue trends are available yet.";

  return {
    totalIssues: issues.length,
    openIssues,
    resolvedIssues,
    urgentIssues,
    averageResolutionHours: resolvedWithDuration
      ? Number((totalResolutionHours / resolvedWithDuration).toFixed(1))
      : 0,
    topCategories,
    statusBreakdown,
    hotspots,
    backlogMetrics,
    trendSignals,
    trendSummary
  };
}

async function askCivicAssistant(question) {
  const issues = await Issue.find().sort({ createdAt: -1 }).limit(8);
  const fallback = buildDeterministicAssistantFallback(question, issues);

  const compactIssueContext = issues
    .map(
      (issue) =>
        `#${issue._id}: ${issue.title} | ${issue.status} | ${issue.category} | ${issue.location}`
    )
    .join("\n");

  const response = await assistantGraph.invoke({
    question,
    issueContext: compactIssueContext || "No issues available.",
    fallback
  });

  return {
    answer: response.answer || fallback.answer,
    suggestedActions: Array.isArray(response.suggestedActions)
      ? response.suggestedActions
      : fallback.suggestedActions,
    citedIssueIds: Array.isArray(response.citedIssueIds)
      ? response.citedIssueIds
      : fallback.citedIssueIds
  };
}

module.exports = {
  analyzeCommunityInsights,
  askCivicAssistant,
  classifyIssue,
  getDashboardSummary,
  summarizeIssue
};
