const { serviceRequest } = require("./serviceClient");

const ANALYTICS_SERVICE_URL = process.env.ANALYTICS_SERVICE_URL || "http://127.0.0.1:4004";

function classifyIssue(id) {
  return serviceRequest(ANALYTICS_SERVICE_URL, `/issues/${id}/classify`, {
    method: "POST"
  });
}

function summarizeIssue(id) {
  return serviceRequest(ANALYTICS_SERVICE_URL, `/issues/${id}/summarize`, {
    method: "POST"
  });
}

function analyzeCommunityInsights(id) {
  return serviceRequest(ANALYTICS_SERVICE_URL, `/issues/${id}/community-insights`, {
    method: "POST"
  });
}

function getDashboardSummary() {
  return serviceRequest(ANALYTICS_SERVICE_URL, "/dashboard-summary");
}

function askCivicAssistant(question) {
  return serviceRequest(ANALYTICS_SERVICE_URL, "/assistant/ask", {
    method: "POST",
    body: { question }
  });
}

module.exports = {
  analyzeCommunityInsights,
  askCivicAssistant,
  classifyIssue,
  getDashboardSummary,
  summarizeIssue
};
