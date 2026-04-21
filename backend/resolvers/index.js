const User = require("../models/User");
const authClient = require("../clients/authClient");
const issueClient = require("../clients/issueClient");
const analyticsClient = require("../clients/analyticsClient");
const { sanitizeUser } = require("../utils/auth");

module.exports = {
  Query: {
    me: async (_, __, context) => {
      if (!context.user?.id) {
        return null;
      }

      const payload = await authClient.getUserById(context.user.id);
      return payload.user;
    },
    users: async (_, { role }) => {
      const payload = await authClient.listUsers(role);
      return payload.users;
    },
    issues: async (_, filters, context) => {
      const payload = await issueClient.listIssues({
        ...filters,
        requesterId: context.user?.id,
        requesterRole: context.user?.role
      });
      return payload.issues;
    },
    issue: async (_, { id }) => {
      const payload = await issueClient.getIssueById(id);
      return payload.issue;
    },
    urgentAlerts: async () => {
      const payload = await issueClient.getUrgentAlerts();
      return payload.alerts;
    },
    notifications: async (_, { unreadOnly }, context) => {
      const payload = await issueClient.listNotifications(context.user, unreadOnly);
      return payload.notifications;
    },
    dashboardSummary: async () => {
      const payload = await analyticsClient.getDashboardSummary();
      return payload.summary;
    },
    askCivicAssistant: async (_, { question }) => {
      const payload = await analyticsClient.askCivicAssistant(question);
      return payload.response;
    }
  },
  Mutation: {
    register: async (_, { input }) => authClient.register(input),
    login: async (_, { input }) => authClient.login(input),
    createIssue: async (_, { input }, context) => {
      const payload = await issueClient.createIssue(input, context.user);
      return payload.issue;
    },
    updateIssue: async (_, { id, input }, context) => {
      const payload = await issueClient.updateIssue(id, input, context.user);
      return payload.issue;
    },
    classifyIssue: async (_, { id }) => {
      const payload = await analyticsClient.classifyIssue(id);
      return payload.issue;
    },
    summarizeIssue: async (_, { id }) => {
      const payload = await analyticsClient.summarizeIssue(id);
      return payload.issue;
    },
    analyzeCommunityInsights: async (_, { id }) => {
      const payload = await analyticsClient.analyzeCommunityInsights(id);
      return payload.issue;
    },
    markNotificationRead: async (_, { id }, context) => {
      const payload = await issueClient.markNotificationRead(id, context.user);
      return payload.notification;
    },
    addComment: async (_, { input }, context) => {
      const payload = await issueClient.addComment(input.issueId, input.message, context.user);
      return payload.issue;
    },
    toggleUpvote: async (_, { issueId }, context) => {
      const payload = await issueClient.toggleUpvote(issueId, context.user);
      return payload.issue;
    },
    volunteerForIssue: async (_, { input }, context) => {
      const payload = await issueClient.volunteerForIssue(
        input.issueId,
        input.note,
        context.user
      );
      return payload.issue;
    }
  },
  Issue: {
    reporter: async (issue) => {
      const user = await User.findById(issue.reporterId);
      return sanitizeUser(user);
    },
    assignedTo: async (issue) => {
      if (!issue.assignedToId) {
        return null;
      }

      const user = await User.findById(issue.assignedToId);
      return sanitizeUser(user);
    },
    tags: (issue) => issue.tags || [],
    upvotes: (issue) => issue.upvotes || [],
    comments: (issue) => issue.comments || [],
    volunteers: (issue) => issue.volunteers || [],
    statusHistory: (issue) => issue.statusHistory || []
  }
};
