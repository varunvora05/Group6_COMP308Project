const { serviceRequest } = require("./serviceClient");

const ISSUE_SERVICE_URL = process.env.ISSUE_SERVICE_URL || "http://127.0.0.1:4003";

function toQueryString(filters = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

function listIssues(filters) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues${toQueryString(filters)}`);
}

function getIssueById(id) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues/${id}`);
}

function createIssue(input, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, "/issues", {
    method: "POST",
    body: { input, currentUser }
  });
}

function updateIssue(id, input, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues/${id}`, {
    method: "PATCH",
    body: { input, currentUser }
  });
}

function getUrgentAlerts() {
  return serviceRequest(ISSUE_SERVICE_URL, "/alerts/urgent");
}

function listNotifications(currentUser, unreadOnly) {
  const query = toQueryString({
    userId: currentUser?.id,
    role: currentUser?.role,
    unreadOnly
  });

  return serviceRequest(ISSUE_SERVICE_URL, `/notifications${query}`);
}

function markNotificationRead(id, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, `/notifications/${id}/read`, {
    method: "PATCH",
    body: { currentUser }
  });
}

function addComment(id, message, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues/${id}/comments`, {
    method: "POST",
    body: { message, currentUser }
  });
}

function toggleUpvote(id, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues/${id}/upvote`, {
    method: "POST",
    body: { currentUser }
  });
}

function volunteerForIssue(id, note, currentUser) {
  return serviceRequest(ISSUE_SERVICE_URL, `/issues/${id}/volunteer`, {
    method: "POST",
    body: { note, currentUser }
  });
}

module.exports = {
  addComment,
  createIssue,
  getIssueById,
  getUrgentAlerts,
  listIssues,
  listNotifications,
  markNotificationRead,
  toggleUpvote,
  updateIssue
  ,
  volunteerForIssue
};
