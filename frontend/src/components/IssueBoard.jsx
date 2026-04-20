import { useEffect, useState } from "react";
import { Badge, Button, ButtonGroup, Card, Col, Form, Row, Stack } from "react-bootstrap";

function formatDate(value) {
  if (!value) {
    return "Just now";
  }

  return new Date(value).toLocaleString();
}

function StaffControls({ issue, staffUsers, onAction, submitting }) {
  const [form, setForm] = useState({
    status: issue.status,
    priority: issue.priority || "MEDIUM",
    alertLevel: issue.alertLevel || "NORMAL",
    assignedToId: issue.assignedToId || "",
    assignedTeam: issue.assignedTeam || "Operations",
    triageNotes: issue.triageNotes || "",
    resolutionSummary: issue.resolutionSummary || ""
  });

  return (
    <div className="staff-controls">
      <Row className="g-2">
        <Col md={4}>
          <Form.Select
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="ESCALATED">ESCALATED</option>
            <option value="RESOLVED">RESOLVED</option>
          </Form.Select>
        </Col>
        <Col md={4}>
          <Form.Select
            value={form.priority}
            onChange={(event) => setForm({ ...form, priority: event.target.value })}
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </Form.Select>
        </Col>
        <Col md={4}>
          <Form.Select
            value={form.alertLevel}
            onChange={(event) => setForm({ ...form, alertLevel: event.target.value })}
          >
            <option value="NORMAL">NORMAL</option>
            <option value="WATCH">WATCH</option>
            <option value="URGENT">URGENT</option>
          </Form.Select>
        </Col>
        <Col md={6}>
          <Form.Select
            value={form.assignedToId}
            onChange={(event) => setForm({ ...form, assignedToId: event.target.value })}
          >
            <option value="">Unassigned</option>
            {staffUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.department || "Staff"})
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={6}>
          <Form.Control
            value={form.assignedTeam}
            onChange={(event) => setForm({ ...form, assignedTeam: event.target.value })}
            placeholder="Assigned team"
          />
        </Col>
        <Col xs={12}>
          <Form.Control
            value={form.triageNotes}
            onChange={(event) => setForm({ ...form, triageNotes: event.target.value })}
            placeholder="Triage notes"
          />
        </Col>
        <Col xs={12}>
          <Form.Control
            value={form.resolutionSummary}
            onChange={(event) => setForm({ ...form, resolutionSummary: event.target.value })}
            placeholder="Resolution summary"
          />
        </Col>
      </Row>

      <ButtonGroup className="mt-3 flex-wrap">
        <Button size="sm" disabled={submitting} onClick={() => onAction("update", issue.id, form)}>
          Save update
        </Button>
        <Button
          size="sm"
          variant="outline-secondary"
          disabled={submitting}
          onClick={() => onAction("classify", issue.id)}
        >
          AI classify
        </Button>
        <Button
          size="sm"
          variant="outline-secondary"
          disabled={submitting}
          onClick={() => onAction("summarize", issue.id)}
        >
          AI summarize
        </Button>
      </ButtonGroup>
    </div>
  );
}

function AdvocateControls({ issue, me, onAction, submitting }) {
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const hasUpvoted = (issue.upvotes || []).some((entry) => entry.userId === me?.id);
  const hasVolunteered = (issue.volunteers || []).some((entry) => entry.userId === me?.id);

  return (
    <div className="staff-controls">
      <div className="d-flex flex-wrap gap-2 mb-3">
        <Badge bg="secondary">{(issue.upvotes || []).length} support votes</Badge>
        <Badge bg="info">{(issue.comments || []).length} comments</Badge>
        <Badge bg="success">{(issue.volunteers || []).length} volunteers</Badge>
      </div>

      <ButtonGroup className="flex-wrap mb-3">
        <Button
          size="sm"
          variant={hasUpvoted ? "success" : "outline-secondary"}
          disabled={submitting}
          onClick={() => onAction("upvote", issue.id)}
        >
          {hasUpvoted ? "Remove upvote" : "Upvote issue"}
        </Button>
        <Button
          size="sm"
          variant={hasVolunteered ? "success" : "outline-secondary"}
          disabled={submitting || hasVolunteered}
          onClick={() => onAction("volunteer", issue.id, { note })}
        >
          {hasVolunteered ? "Already volunteered" : "Volunteer support"}
        </Button>
      </ButtonGroup>

      <Form.Control
        className="mb-2"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Volunteer note for municipal staff"
      />
      <Form.Control
        className="mb-2"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Add a community support comment"
      />
      <Button
        size="sm"
        disabled={submitting || !comment.trim()}
        onClick={() => {
          onAction("comment", issue.id, { message: comment });
          setComment("");
        }}
      >
        Add comment
      </Button>

      {(issue.comments || []).length > 0 ? (
        <Card className="nested-card border-0 mt-3">
          <Card.Body>
            <strong>Community Comments</strong>
            <Stack gap={2} className="mt-2">
              {issue.comments.map((entry) => (
                <div key={entry.id || `${entry.userId}-${entry.createdAt}`}>
                  <div className="small fw-semibold">
                    {entry.userName} ({entry.role})
                  </div>
                  <div className="small text-secondary">{entry.message}</div>
                </div>
              ))}
            </Stack>
          </Card.Body>
        </Card>
      ) : null}
    </div>
  );
}

function IssueBoard({ issues, me, onAction, staffUsers, submitting }) {
  const [showMineOnly, setShowMineOnly] = useState(false);
  const isResident = me?.role === "RESIDENT";
  const isStaff = me?.role === "STAFF";
  const isAdvocate = me?.role === "ADVOCATE";

  useEffect(() => {
    if (isResident) {
      setShowMineOnly(true);
      return;
    }

    setShowMineOnly(false);
  }, [isResident, isStaff, isAdvocate]);

  const engagedIssueIds = new Set(
    issues
      .filter((issue) => {
        if (!me?.id) {
          return false;
        }

        const hasComment = (issue.comments || []).some((entry) => entry.userId === me.id);
        const hasUpvote = (issue.upvotes || []).some((entry) => entry.userId === me.id);
        const hasVolunteer = (issue.volunteers || []).some((entry) => entry.userId === me.id);
        return hasComment || hasUpvote || hasVolunteer;
      })
      .map((issue) => issue.id)
  );

  const visibleIssues = issues.filter((issue) => {
    if (!me) {
      return false;
    }

    if (isResident) {
      return issue.reporterId === me.id || issue.assignedToId === me.id;
    }

    if (isStaff && showMineOnly) {
      return issue.assignedToId === me.id;
    }

    if (isAdvocate && showMineOnly) {
      return engagedIssueIds.has(issue.id);
    }

    return true;
  });

  const boardLabel = isResident
    ? "Resident Tracking"
    : isStaff
      ? "Staff Dashboard"
      : "Community Advocate Monitor";
  const toggleLabel = isStaff
    ? showMineOnly
      ? "Show all issues"
      : "Show assigned to me"
    : showMineOnly
      ? "Show all issues"
      : "Show my engagement";
  const emptyMessage = isResident
    ? "Your reported issues and assigned updates will appear here."
    : isStaff
      ? "No staff-managed issues match the current filter."
      : "No supported issues match your current engagement filter.";

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="section-kicker mb-1">{boardLabel}</p>
            <h4 className="mb-0">Issue Board</h4>
          </div>
          {!isResident ? (
            <Button
              variant="outline-secondary"
              onClick={() => setShowMineOnly((current) => !current)}
            >
              {toggleLabel}
            </Button>
          ) : null}
        </div>

        <Row className="g-3">
          {visibleIssues.length === 0 ? (
            <Col xs={12}>
              <Card className="nested-card border-0">
                <Card.Body className="text-secondary">{emptyMessage}</Card.Body>
              </Card>
            </Col>
          ) : null}
          {visibleIssues.map((issue) => (
            <Col xl={6} key={issue.id}>
              <Card className="issue-card border-0 h-100">
                <Card.Body>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    <Badge bg="primary">{issue.status}</Badge>
                    <Badge bg="secondary">{issue.category || "General"}</Badge>
                    <Badge bg={issue.alertLevel === "URGENT" ? "danger" : "warning"}>
                      {issue.alertLevel}
                    </Badge>
                  </div>
                  <h5>{issue.title}</h5>
                  <p className="text-secondary">{issue.description}</p>
                  <Stack gap={1} className="small text-secondary mb-3">
                    <span>
                      <strong>Location:</strong> {issue.location}
                    </span>
                    <span>
                      <strong>Neighborhood:</strong> {issue.neighborhood || "Not provided"}
                    </span>
                    <span>
                      <strong>Reporter:</strong> {issue.reporter?.name || issue.reporterId}
                    </span>
                    <span>
                      <strong>Assigned:</strong> {issue.assignedTo?.name || issue.assignedTeam || "Unassigned"}
                    </span>
                    <span>
                      <strong>Created:</strong> {formatDate(issue.createdAt)}
                    </span>
                  </Stack>

                  {issue.photoUrl ? (
                    <img src={issue.photoUrl} alt={issue.title} className="issue-thumb mb-3" />
                  ) : null}

                  <Card className="nested-card border-0 mb-3">
                    <Card.Body>
                      <strong>AI Summary</strong>
                      <p className="mb-1 text-secondary">
                        {issue.aiSummary || "Run AI summarization to generate a staff-ready summary."}
                      </p>
                      <strong>Suggested Action</strong>
                      <p className="mb-0 text-secondary">
                        {issue.aiSuggestedAction || "No AI action suggested yet."}
                      </p>
                    </Card.Body>
                  </Card>

                  {isStaff ? (
                    <StaffControls
                      issue={issue}
                      staffUsers={staffUsers}
                      onAction={onAction}
                      submitting={submitting}
                    />
                  ) : null}
                  {isAdvocate ? (
                    <AdvocateControls
                      issue={issue}
                      me={me}
                      onAction={onAction}
                      submitting={submitting}
                    />
                  ) : null}
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Card.Body>
    </Card>
  );
}

export default IssueBoard;
