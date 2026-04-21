import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Navbar, Row, Spinner } from "react-bootstrap";

import {
  ADD_COMMENT_MUTATION,
  ANALYZE_COMMUNITY_MUTATION,
  ASK_ASSISTANT_QUERY,
  CLASSIFY_ISSUE_MUTATION,
  CREATE_ISSUE_MUTATION,
  DASHBOARD_QUERY,
  LOGIN_MUTATION,
  MARK_NOTIFICATION_READ_MUTATION,
  REGISTER_MUTATION,
  SUMMARIZE_ISSUE_MUTATION,
  TOGGLE_UPVOTE_MUTATION,
  UPDATE_ISSUE_MUTATION,
  VOLUNTEER_MUTATION,
  graphqlRequest
} from "./api";
import AnalyticsPanel from "./components/AnalyticsPanel";
import AdvocateEngagementPanel from "./components/AdvocateEngagementPanel";
import AssistantPanel from "./components/AssistantPanel";
import AuthPanel from "./components/AuthPanel";
import IssueBoard from "./components/IssueBoard";
import IssueFormPanel from "./components/IssueFormPanel";
import NotificationPanel from "./components/NotificationPanel";
import StaffOperationsPanel from "./components/StaffOperationsPanel";

function formatRoleLabel(role) {
  if (role === "ADVOCATE") {
    return "Community Activist";
  }

  if (role === "STAFF") {
    return "Municipal Staff";
  }

  if (role === "RESIDENT") {
    return "Resident";
  }

  return role || "Authenticated";
}

const ROLE_CONFIG = {
  RESIDENT: {
    badge: "Resident Access",
    title: "Report issues, track progress, and stay updated on neighborhood alerts.",
    description:
      "Residents can submit civic issues with geotags and photos, follow their status, and receive real-time notifications when something changes.",
    features: [
      "Issue Reporting & Tracking",
      "Geotag + photo submission",
      "Real-time notifications & urgent alerts"
    ]
  },
  STAFF: {
    badge: "Municipal Staff Access",
    title: "Manage incoming issues with AI triage, assignments, and analytics.",
    description:
      "Municipal staff can review the full issue queue, assign work, update statuses, classify reports with AI, and monitor trend insights across neighborhoods.",
    features: [
      "Issue Management Dashboard",
      "Assignments, status updates, and AI triage",
      "Heatmap, backlog tracking, and trend insights"
    ]
  },
  ADVOCATE: {
    badge: "Community Activist Access",
    title: "Support residents through engagement, visibility, and volunteer coordination.",
    description:
      "Community activists can monitor issues across neighborhoods, add support comments, upvote urgent concerns, and volunteer to assist with local coordination.",
    features: [
      "Community engagement tools",
      "Comments and support upvotes",
      "Volunteer coordination"
    ]
  }
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("civiccase_token") || "");
  const [me, setMe] = useState(null);
  const [staffUsers, setStaffUsers] = useState([]);
  const [issues, setIssues] = useState([]);
  const [urgentAlerts, setUrgentAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "RESIDENT",
    department: "Community Services"
  });
  const [issueForm, setIssueForm] = useState({
    title: "",
    description: "",
    location: "",
    neighborhood: "",
    latitude: null,
    longitude: null,
    photoUrl: ""
  });
  const [chatQuestion, setChatQuestion] = useState("What urgent safety issues need immediate attention?");
  const [chatResponse, setChatResponse] = useState(null);

  const isResident = me?.role === "RESIDENT";
  const isStaff = me?.role === "STAFF";
  const isAdvocate = me?.role === "ADVOCATE";
  const roleDetails = ROLE_CONFIG[me?.role] || null;

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications]
  );

  async function refreshData(currentToken = token, withSpinner = true) {
    if (!currentToken) {
      return;
    }

    if (withSpinner) {
      setLoading(true);
    }
    setError("");

    try {
      const data = await graphqlRequest(DASHBOARD_QUERY, {}, currentToken);
      setMe(data.me);
      setStaffUsers(data.users || []);
      setIssues(data.issues || []);
      setUrgentAlerts(data.urgentAlerts || []);
      setNotifications(data.notifications || []);
      setSummary(data.dashboardSummary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      if (withSpinner) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    refreshData(token);
    const intervalId = window.setInterval(() => {
      refreshData(token, false);
    }, 8000);

    return () => window.clearInterval(intervalId);
  }, [token]);

  async function handleAuthSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const mutation = authMode === "register" ? REGISTER_MUTATION : LOGIN_MUTATION;
    const input =
      authMode === "register"
        ? authForm
        : { email: authForm.email, password: authForm.password };

    try {
      const data = await graphqlRequest(mutation, { input });
      const payload = data.register || data.login;

      localStorage.setItem("civiccase_token", payload.token);
      setToken(payload.token);
      setSuccess(authMode === "register" ? "Account created successfully." : "Welcome back.");
      await refreshData(payload.token);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleIssueSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await graphqlRequest(CREATE_ISSUE_MUTATION, { input: issueForm }, token);
      setIssueForm({
        title: "",
        description: "",
        location: "",
        neighborhood: "",
        latitude: null,
        longitude: null,
        photoUrl: ""
      });
      setSuccess("Issue submitted successfully.");
      await refreshData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleIssueAction(action, issueId, input = {}) {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (action === "update") {
        await graphqlRequest(UPDATE_ISSUE_MUTATION, { id: issueId, input }, token);
        setSuccess("Issue updated successfully.");
      }

      if (action === "classify") {
        await graphqlRequest(CLASSIFY_ISSUE_MUTATION, { id: issueId }, token);
        setSuccess("AI classification completed.");
      }

      if (action === "triage") {
        await graphqlRequest(CLASSIFY_ISSUE_MUTATION, { id: issueId }, token);
        await graphqlRequest(SUMMARIZE_ISSUE_MUTATION, { id: issueId }, token);
        setSuccess("AI triage completed.");
      }

      if (action === "summarize") {
        await graphqlRequest(SUMMARIZE_ISSUE_MUTATION, { id: issueId }, token);
        setSuccess("AI summary refreshed.");
      }

      if (action === "communityInsights") {
        await graphqlRequest(ANALYZE_COMMUNITY_MUTATION, { id: issueId }, token);
        setSuccess("Community engagement insights refreshed.");
      }

      if (action === "comment") {
        await graphqlRequest(
          ADD_COMMENT_MUTATION,
          { input: { issueId, message: input.message } },
          token
        );
        setSuccess("Comment added successfully.");
      }

      if (action === "upvote") {
        await graphqlRequest(TOGGLE_UPVOTE_MUTATION, { issueId }, token);
        setSuccess("Support vote updated.");
      }

      if (action === "volunteer") {
        await graphqlRequest(
          VOLUNTEER_MUTATION,
          { input: { issueId, note: input.note || "" } },
          token
        );
        setSuccess("Volunteer support recorded.");
      }

      await refreshData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssistantSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const data = await graphqlRequest(ASK_ASSISTANT_QUERY, { question: chatQuestion }, token);
      setChatResponse(data.askCivicAssistant);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkNotificationRead(id) {
    try {
      await graphqlRequest(MARK_NOTIFICATION_READ_MUTATION, { id }, token);
      await refreshData(token, false);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem("civiccase_token");
    setToken("");
    setMe(null);
    setIssues([]);
    setNotifications([]);
    setSummary(null);
    setChatResponse(null);
    setSuccess("You have been signed out.");
  }

  return (
    <div className="app-shell">
      <Navbar className="topbar" expand="lg">
        <Container fluid="lg">
          <Navbar.Brand className="brand-mark">CivicCase</Navbar.Brand>
          {token ? (
            <div className="d-flex align-items-center gap-3">
              <Badge bg="danger">{unreadCount} new</Badge>
              <div className="text-end">
                <div className="fw-semibold">{me?.name || "Loading user..."}</div>
                <div className="small text-secondary">{formatRoleLabel(me?.role)}</div>
              </div>
              <Button variant="outline-dark" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          ) : null}
        </Container>
      </Navbar>

        <Container fluid="lg" className="py-4">
          <section className="simple-hero mb-4">
            <Card className="soft-card border-0 shadow-sm">
              <Card.Body className="py-4">
                <h1 className="mb-2">CivicCase</h1>
                <p className="text-secondary mb-0">
                  Report issues, manage responses, and review community updates in one place.
                </p>
              </Card.Body>
            </Card>
          </section>

          {error ? <Alert variant="danger">{error}</Alert> : null}
          {success ? <Alert variant="success">{success}</Alert> : null}

          {!token ? (
            <AuthPanel
              authForm={authForm}
              authMode={authMode}
              error={error}
              onModeChange={() => setAuthMode(authMode === "register" ? "login" : "register")}
              onSubmit={handleAuthSubmit}
              setAuthForm={setAuthForm}
              submitting={submitting}
            />
          ) : (
            <>
              {loading ? (
                <div className="loading-strip">
                  <Spinner animation="border" size="sm" />
                  <span>Refreshing dashboard...</span>
                </div>
              ) : null}

              {roleDetails ? (
                <Card className="soft-card border-0 shadow-sm mb-4">
                  <Card.Body>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                      <div>
                        <p className="section-kicker mb-1">{roleDetails.badge}</p>
                        <h3 className="mb-2">{roleDetails.title}</h3>
                        <p className="text-secondary mb-0">{roleDetails.description}</p>
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        {roleDetails.features.map((feature) => (
                          <Badge bg="light" text="dark" key={feature} className="px-3 py-2">
                            {feature}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              ) : null}

              <Row className="g-4 mt-1">
                <Col xl={isResident ? 4 : 12}>
                  <div className="d-grid gap-4">
                    {isResident ? (
                      <NotificationPanel
                        notifications={notifications}
                        onRead={handleMarkNotificationRead}
                      />
                    ) : null}
                    {isResident ? (
                      <IssueFormPanel
                        issueForm={issueForm}
                        setIssueForm={setIssueForm}
                        onSubmit={handleIssueSubmit}
                        submitting={submitting}
                      />
                    ) : null}
                  </div>
                </Col>
                <Col xl={isResident ? 8 : 12}>
                  <div className="d-grid gap-4">
                    {isStaff ? (
                      <Row className="g-4">
                        <Col xl={5}>
                          <StaffOperationsPanel issues={issues} me={me} staffUsers={staffUsers} />
                        </Col>
                        <Col xl={7}>
                          <AnalyticsPanel summary={summary} urgentAlerts={urgentAlerts} />
                        </Col>
                      </Row>
                    ) : null}
                    {isStaff ? (
                      <AssistantPanel
                        chatQuestion={chatQuestion}
                        chatResponse={chatResponse}
                        onSubmit={handleAssistantSubmit}
                        setChatQuestion={setChatQuestion}
                        submitting={submitting}
                      />
                    ) : null}
                    {isAdvocate ? <AdvocateEngagementPanel issues={issues} me={me} /> : null}
                    <IssueBoard
                      issues={issues}
                      me={me}
                      onAction={handleIssueAction}
                      staffUsers={staffUsers}
                      submitting={submitting}
                    />
                  </div>
                </Col>
              </Row>
            </>
          )}
      </Container>
    </div>
  );
}

export default App;
