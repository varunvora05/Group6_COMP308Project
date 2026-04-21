const { gql } = require("apollo-server-express");

module.exports = gql`
  type User {
    id: ID!
    name: String!
    email: String!
    role: String!
    department: String
    createdAt: String
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Issue {
    id: ID!
    title: String!
    description: String!
    status: String!
    location: String!
    latitude: Float
    longitude: Float
    neighborhood: String
    category: String
    priority: String
    alertLevel: String
    photoUrl: String
    aiSummary: String
    aiSuggestedAction: String
    discussionSummary: String
    communitySentiment: String
    communitySentimentScore: Float
    tags: [String!]!
    triageNotes: String
    resolutionSummary: String
    assignedTeam: String
    resolvedAt: String
    upvotes: [IssueUpvote!]!
    comments: [IssueComment!]!
    volunteers: [IssueVolunteer!]!
    statusHistory: [IssueStatusHistory!]!
    reporterId: ID!
    assignedToId: ID
    reporter: User
    assignedTo: User
    createdAt: String
    updatedAt: String
  }

  type CategoryStat {
    label: String!
    count: Int!
  }

  type StatusStat {
    label: String!
    count: Int!
  }

  type AnalyticsSummary {
    totalIssues: Int!
    openIssues: Int!
    resolvedIssues: Int!
    urgentIssues: Int!
    averageResolutionHours: Float!
    topCategories: [CategoryStat!]!
    statusBreakdown: [StatusStat!]!
    hotspots: [HeatmapPoint!]!
    backlogMetrics: [QueueMetric!]!
    trendSignals: [TrendSignal!]!
    trendSummary: String!
  }

  type HeatmapPoint {
    label: String!
    count: Int!
    latitude: Float
    longitude: Float
  }

  type ChatResponse {
    answer: String!
    suggestedActions: [String!]!
    citedIssueIds: [ID!]!
  }

  type Notification {
    id: ID!
    title: String!
    message: String!
    type: String!
    userId: ID
    issueId: ID
    isRead: Boolean!
    createdAt: String
  }

  type IssueUpvote {
    userId: ID
    name: String
  }

  type IssueComment {
    id: ID
    userId: ID
    userName: String
    role: String
    message: String
    createdAt: String
  }

  type IssueVolunteer {
    id: ID
    userId: ID
    userName: String
    note: String
    createdAt: String
  }

  type IssueStatusHistory {
    id: ID
    status: String
    changedAt: String
    note: String
  }

  type QueueMetric {
    label: String!
    count: Int!
    detail: String!
  }

  type TrendSignal {
    title: String!
    description: String!
    severity: String!
    relatedLabel: String
  }

  input RegisterInput {
    name: String!
    email: String!
    password: String!
    role: String
    department: String
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateIssueInput {
    title: String!
    description: String!
    location: String!
    latitude: Float
    longitude: Float
    neighborhood: String
    photoUrl: String
  }

  input UpdateIssueInput {
    status: String
    location: String
    latitude: Float
    longitude: Float
    neighborhood: String
    category: String
    priority: String
    alertLevel: String
    photoUrl: String
    aiSummary: String
    aiSuggestedAction: String
    triageNotes: String
    resolutionSummary: String
    assignedTeam: String
    assignedToId: ID
  }

  input AddCommentInput {
    issueId: ID!
    message: String!
  }

  input VolunteerInput {
    issueId: ID!
    note: String
  }

  type Query {
    me: User
    users(role: String): [User!]!
    issues(status: String, category: String, mineOnly: Boolean, urgentOnly: Boolean): [Issue!]!
    issue(id: ID!): Issue
    urgentAlerts: [Issue!]!
    notifications(unreadOnly: Boolean): [Notification!]!
    dashboardSummary: AnalyticsSummary!
    askCivicAssistant(question: String!): ChatResponse!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    createIssue(input: CreateIssueInput!): Issue!
    updateIssue(id: ID!, input: UpdateIssueInput!): Issue!
    classifyIssue(id: ID!): Issue!
    summarizeIssue(id: ID!): Issue!
    analyzeCommunityInsights(id: ID!): Issue!
    markNotificationRead(id: ID!): Notification!
    addComment(input: AddCommentInput!): Issue!
    toggleUpvote(issueId: ID!): Issue!
    volunteerForIssue(input: VolunteerInput!): Issue!
  }
`;
