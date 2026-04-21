const mongoose = require("mongoose");

const Issue = require("../models/Issue");
const { createNotification } = require("./notificationService");
const { requireAuth, requireRole } = require("../utils/auth");

function inferCategory(text) {
  const value = text.toLowerCase();

  if (value.includes("pothole") || value.includes("road")) {
    return "Road Maintenance";
  }

  if (value.includes("light") || value.includes("streetlight")) {
    return "Lighting";
  }

  if (value.includes("flood") || value.includes("drain")) {
    return "Flooding";
  }

  if (value.includes("safety") || value.includes("hazard")) {
    return "Safety Hazard";
  }

  if (value.includes("garbage") || value.includes("waste")) {
    return "Sanitation";
  }

  return "General";
}

function inferPriority(text) {
  const value = text.toLowerCase();

  if (value.includes("urgent") || value.includes("danger") || value.includes("accident")) {
    return "HIGH";
  }

  if (value.includes("blocked") || value.includes("flood")) {
    return "HIGH";
  }

  if (value.includes("broken") || value.includes("damaged")) {
    return "MEDIUM";
  }

  return "LOW";
}

function inferAlertLevel(text) {
  const value = text.toLowerCase();

  if (value.includes("danger") || value.includes("injury") || value.includes("fire")) {
    return "URGENT";
  }

  if (value.includes("flood") || value.includes("blocked")) {
    return "WATCH";
  }

  return "NORMAL";
}

function normalizeIssue(issueDoc) {
  if (!issueDoc) {
    return null;
  }

  return {
    ...issueDoc.toObject(),
    id: issueDoc._id.toString(),
    reporterId: issueDoc.reporterId?.toString(),
    assignedToId: issueDoc.assignedToId?.toString(),
    upvotes: (issueDoc.upvotes || []).map((entry) => ({
      userId: entry.userId?.toString(),
      name: entry.name
    })),
    comments: (issueDoc.comments || []).map((entry) => ({
      id: entry._id?.toString(),
      userId: entry.userId?.toString(),
      userName: entry.userName,
      role: entry.role,
      message: entry.message,
      createdAt: entry.createdAt?.toISOString()
    })),
    volunteers: (issueDoc.volunteers || []).map((entry) => ({
      id: entry._id?.toString(),
      userId: entry.userId?.toString(),
      userName: entry.userName,
      note: entry.note,
      createdAt: entry.createdAt?.toISOString()
    })),
    statusHistory: (issueDoc.statusHistory || []).map((entry) => ({
      id: entry._id?.toString(),
      status: entry.status,
      changedAt: entry.changedAt?.toISOString(),
      note: entry.note
    })),
    discussionSummary: issueDoc.discussionSummary,
    communitySentiment: issueDoc.communitySentiment || "NEUTRAL",
    communitySentimentScore: issueDoc.communitySentimentScore ?? 0,
    createdAt: issueDoc.createdAt?.toISOString(),
    updatedAt: issueDoc.updatedAt?.toISOString()
  };
}

async function createIssue(input, currentUser) {
  requireAuth(currentUser);

  if (!input.title?.trim() || !input.description?.trim() || !input.location?.trim()) {
    throw new Error("Title, description, and location are required.");
  }

  const combinedText = `${input.title || ""} ${input.description || ""}`;
  const issue = await Issue.create({
    title: input.title?.trim(),
    description: input.description?.trim(),
    location: input.location?.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    neighborhood: input.neighborhood?.trim(),
    photoUrl: input.photoUrl?.trim(),
    category: inferCategory(combinedText),
    priority: inferPriority(combinedText),
    alertLevel: inferAlertLevel(combinedText),
    assignedTeam: "Operations",
    discussionSummary: "No community discussion yet.",
    communitySentiment: "NEUTRAL",
    communitySentimentScore: 0,
    statusHistory: [{ status: "OPEN", note: "Issue reported by resident." }],
    reporterId: currentUser.id
  });

  await createNotification({
    userId: currentUser.id,
    issueId: issue._id,
    type: "ISSUE_CREATED",
    title: "Issue submitted",
    message: `Your report "${issue.title}" has been submitted successfully.`
  });

  await createNotification({
    audienceRoles: ["STAFF", "ADVOCATE"],
    issueId: issue._id,
    type: "STAFF_ALERT",
    title: "New issue requires triage",
    message: `${issue.title} was reported in ${issue.location}.`
  });

  return normalizeIssue(issue);
}

async function updateIssue(id, input, currentUser) {
  requireRole(currentUser, ["STAFF", "ADVOCATE"]);

  if (!mongoose.isValidObjectId(id)) {
    throw new Error("Invalid issue id.");
  }

  const issue = await Issue.findById(id);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const previousStatus = issue.status;

  const updatableFields = [
    "status",
    "category",
    "priority",
    "alertLevel",
    "photoUrl",
    "aiSummary",
    "aiSuggestedAction",
    "neighborhood",
    "triageNotes",
    "resolutionSummary",
    "assignedTeam"
  ];

  for (const field of updatableFields) {
    if (input[field] !== undefined && input[field] !== null) {
      issue[field] = input[field];
    }
  }

  if (input.assignedToId !== undefined) {
    issue.assignedToId = input.assignedToId || null;
  }

  if (input.location !== undefined && input.location !== null) {
    issue.location = input.location;
  }

  if (input.latitude !== undefined) {
    issue.latitude = input.latitude;
  }

  if (input.longitude !== undefined) {
    issue.longitude = input.longitude;
  }

  if (input.status && input.status !== previousStatus) {
    issue.statusHistory.push({
      status: input.status,
      note: input.triageNotes || input.resolutionSummary || "Status updated by staff."
    });
  }

  if (input.status === "RESOLVED" && !issue.resolvedAt) {
    issue.resolvedAt = new Date();
  }

  await issue.save();

  await createNotification({
    userId: issue.reporterId,
    issueId: issue._id,
    type: "ISSUE_UPDATED",
    title: "Issue status updated",
    message: `${issue.title} is now marked as ${issue.status}.`
  });

  return normalizeIssue(issue);
}

async function listIssues(filters = {}, currentUser) {
  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.urgentOnly) {
    query.alertLevel = "URGENT";
  }

  if (filters.mineOnly) {
    requireAuth(currentUser);
    query.reporterId = currentUser.id;
  }

  const issues = await Issue.find(query).sort({ createdAt: -1 });
  return issues.map(normalizeIssue);
}

async function getIssueById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new Error("Invalid issue id.");
  }

  const issue = await Issue.findById(id);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  return normalizeIssue(issue);
}

async function getUrgentAlerts() {
  const issues = await Issue.find({ alertLevel: "URGENT" }).sort({ updatedAt: -1 }).limit(10);
  return issues.map(normalizeIssue);
}

async function addComment(issueId, message, currentUser) {
  requireRole(currentUser, ["ADVOCATE"]);

  if (!message?.trim()) {
    throw new Error("Comment message is required.");
  }

  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  issue.comments.push({
    userId: currentUser.id,
    userName: currentUser.name,
    role: currentUser.role,
    message: message.trim()
  });
  await issue.save();

  await createNotification({
    userId: issue.reporterId,
    issueId: issue._id,
    type: "COMMUNITY_COMMENT",
    title: "Community activist comment added",
    message: `${currentUser.name} added support notes to "${issue.title}".`
  });

  return normalizeIssue(issue);
}

async function toggleUpvote(issueId, currentUser) {
  requireRole(currentUser, ["ADVOCATE"]);

  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const existingIndex = issue.upvotes.findIndex(
    (entry) => entry.userId?.toString() === currentUser.id
  );

  if (existingIndex >= 0) {
    issue.upvotes.splice(existingIndex, 1);
  } else {
    issue.upvotes.push({
      userId: currentUser.id,
      name: currentUser.name
    });
  }

  await issue.save();
  return normalizeIssue(issue);
}

async function volunteerForIssue(issueId, note, currentUser) {
  requireRole(currentUser, ["ADVOCATE"]);

  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new Error("Issue not found.");
  }

  const alreadyVolunteered = issue.volunteers.some(
    (entry) => entry.userId?.toString() === currentUser.id
  );

  if (!alreadyVolunteered) {
    issue.volunteers.push({
      userId: currentUser.id,
      userName: currentUser.name,
      note: note?.trim() || ""
    });
    await issue.save();

    await createNotification({
      audienceRoles: ["STAFF"],
      issueId: issue._id,
      type: "VOLUNTEER_SUPPORT",
      title: "Community activist volunteered",
      message: `${currentUser.name} offered support for "${issue.title}".`
    });
  }

  return normalizeIssue(issue);
}

module.exports = {
  addComment,
  createIssue,
  getIssueById,
  getUrgentAlerts,
  listIssues,
  normalizeIssue,
  toggleUpvote,
  updateIssue
  ,
  volunteerForIssue
};
