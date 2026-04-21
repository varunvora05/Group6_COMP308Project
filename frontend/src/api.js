const GRAPHQL_URL = "http://localhost:4001/graphql";

export async function graphqlRequest(query, variables = {}, token = "") {
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ query, variables })
  });

  const payload = await response.json();

  if (payload.errors?.length) {
    throw new Error(payload.errors[0].message);
  }

  return payload.data;
}

export const DASHBOARD_QUERY = `
  query Dashboard {
    me {
      id
      name
      email
      role
      department
    }
    users(role: "STAFF") {
      id
      name
      department
    }
    issues {
      id
      title
      description
      status
      location
      latitude
      longitude
      neighborhood
      category
      priority
      alertLevel
      photoUrl
      aiSummary
      aiSuggestedAction
      discussionSummary
      communitySentiment
      communitySentimentScore
      triageNotes
      resolutionSummary
      assignedTeam
      resolvedAt
      upvotes {
        userId
        name
      }
      comments {
        id
        userId
        userName
        role
        message
        createdAt
      }
      volunteers {
        id
        userId
        userName
        note
        createdAt
      }
      statusHistory {
        id
        status
        changedAt
        note
      }
      reporterId
      assignedToId
      reporter {
        id
        name
      }
      assignedTo {
        id
        name
      }
      createdAt
      updatedAt
    }
    urgentAlerts {
      id
      title
      alertLevel
      location
    }
    notifications {
      id
      title
      message
      type
      issueId
      isRead
      createdAt
    }
    dashboardSummary {
      totalIssues
      openIssues
      resolvedIssues
      urgentIssues
      averageResolutionHours
      trendSummary
      topCategories {
        label
        count
      }
      statusBreakdown {
        label
        count
      }
      hotspots {
        label
        count
        latitude
        longitude
      }
      backlogMetrics {
        label
        count
        detail
      }
      trendSignals {
        title
        description
        severity
        relatedLabel
      }
    }
  }
`;

export const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        name
        email
        role
        department
      }
    }
  }
`;

export const REGISTER_MUTATION = `
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        name
        email
        role
        department
      }
    }
  }
`;

export const CREATE_ISSUE_MUTATION = `
  mutation CreateIssue($input: CreateIssueInput!) {
    createIssue(input: $input) {
      id
    }
  }
`;

export const UPDATE_ISSUE_MUTATION = `
  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {
    updateIssue(id: $id, input: $input) {
      id
    }
  }
`;

export const CLASSIFY_ISSUE_MUTATION = `
  mutation ClassifyIssue($id: ID!) {
    classifyIssue(id: $id) {
      id
    }
  }
`;

export const SUMMARIZE_ISSUE_MUTATION = `
  mutation SummarizeIssue($id: ID!) {
    summarizeIssue(id: $id) {
      id
    }
  }
`;

export const ANALYZE_COMMUNITY_MUTATION = `
  mutation AnalyzeCommunityInsights($id: ID!) {
    analyzeCommunityInsights(id: $id) {
      id
    }
  }
`;

export const MARK_NOTIFICATION_READ_MUTATION = `
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id) {
      id
      isRead
    }
  }
`;

export const ASK_ASSISTANT_QUERY = `
  query AskAssistant($question: String!) {
    askCivicAssistant(question: $question) {
      answer
      suggestedActions
      citedIssueIds
    }
  }
`;

export const ADD_COMMENT_MUTATION = `
  mutation AddComment($input: AddCommentInput!) {
    addComment(input: $input) {
      id
    }
  }
`;

export const TOGGLE_UPVOTE_MUTATION = `
  mutation ToggleUpvote($issueId: ID!) {
    toggleUpvote(issueId: $issueId) {
      id
    }
  }
`;

export const VOLUNTEER_MUTATION = `
  mutation VolunteerForIssue($input: VolunteerInput!) {
    volunteerForIssue(input: $input) {
      id
    }
  }
`;
