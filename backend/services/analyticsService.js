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
    return {
      answer: response.answer || state.fallback.answer,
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

async function generateStructuredResponse(prompt, fallback) {
  const model = getModel();
  if (!model) {
    return fallback;
  }

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return safeJsonParse(text) || fallback;
  } catch (error) {
    return fallback;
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
    trendSummary
  };
}

async function askCivicAssistant(question) {
  const issues = await Issue.find().sort({ createdAt: -1 }).limit(8);
  const fallback = {
    answer:
      "I could not reach the AI model, but you can still review open, resolved, and urgent issues through the dashboard summary query.",
    suggestedActions: [
      "Query dashboardSummary for a quick overview.",
      "Query urgentAlerts to surface high-priority cases."
    ],
    citedIssueIds: issues.slice(0, 3).map((issue) => issue._id.toString())
  };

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
  askCivicAssistant,
  classifyIssue,
  getDashboardSummary,
  summarizeIssue
};
