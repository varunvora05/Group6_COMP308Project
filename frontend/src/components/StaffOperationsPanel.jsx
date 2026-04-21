import { Badge, Card, ListGroup, ProgressBar, Stack } from "react-bootstrap";

function issuePriorityScore(issue) {
  const alertScore = issue.alertLevel === "URGENT" ? 3 : issue.alertLevel === "WATCH" ? 2 : 1;
  const priorityScore = issue.priority === "HIGH" ? 3 : issue.priority === "MEDIUM" ? 2 : 1;
  const assignmentScore = issue.assignedToId ? 0 : 2;
  return alertScore + priorityScore + assignmentScore;
}

function StaffOperationsPanel({ issues, me, staffUsers }) {
  const activeIssues = issues.filter((issue) => issue.status !== "RESOLVED");
  const urgentQueue = activeIssues
    .filter((issue) => issue.alertLevel === "URGENT" || issue.status === "ESCALATED")
    .sort((left, right) => issuePriorityScore(right) - issuePriorityScore(left))
    .slice(0, 4);
  const needsAssignment = activeIssues.filter((issue) => !issue.assignedToId).slice(0, 4);
  const needsTriage = activeIssues
    .filter((issue) => !issue.aiSummary || !issue.aiSuggestedAction)
    .slice(0, 4);
  const assignedToMe = activeIssues.filter((issue) => issue.assignedToId === me?.id);

  const maxLoad = Math.max(
    1,
    ...staffUsers.map(
      (staffUser) => activeIssues.filter((issue) => issue.assignedToId === staffUser.id).length
    )
  );

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="section-kicker mb-1">Municipal Staff</p>
            <h4 className="mb-0">Operations Queue</h4>
          </div>
          <Badge bg="dark">{assignedToMe.length} assigned to you</Badge>
        </div>

        <div className="queue-grid">
          <Card className="nested-card border-0">
            <Card.Body>
              <h6 className="mb-2">Urgent Triage</h6>
              <ListGroup variant="flush">
                {urgentQueue.length === 0 ? (
                  <ListGroup.Item className="px-0 text-secondary">No urgent queue items.</ListGroup.Item>
                ) : null}
                {urgentQueue.map((issue) => (
                  <ListGroup.Item key={issue.id} className="px-0">
                    <div className="fw-semibold">{issue.title}</div>
                    <div className="small text-secondary">
                      {issue.location} • {issue.status} • {issue.priority}
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>

          <Card className="nested-card border-0">
            <Card.Body>
              <h6 className="mb-2">Needs Assignment</h6>
              <ListGroup variant="flush">
                {needsAssignment.length === 0 ? (
                  <ListGroup.Item className="px-0 text-secondary">Every active issue has an owner.</ListGroup.Item>
                ) : null}
                {needsAssignment.map((issue) => (
                  <ListGroup.Item key={issue.id} className="px-0">
                    <div className="fw-semibold">{issue.title}</div>
                    <div className="small text-secondary">
                      {issue.neighborhood || issue.location} • {issue.alertLevel}
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>
        </div>

        <Card className="nested-card border-0 mt-3">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0">AI Triage Coverage</h6>
              <Badge bg="warning" text="dark">
                {needsTriage.length} visible next
              </Badge>
            </div>
            <Stack gap={2}>
              {needsTriage.length === 0 ? (
                <div className="text-secondary small">All active issues already have AI guidance attached.</div>
              ) : null}
              {needsTriage.map((issue) => (
                <div key={issue.id} className="queue-row">
                  <div>
                    <div className="fw-semibold">{issue.title}</div>
                    <div className="small text-secondary">{issue.category || "General"} • {issue.location}</div>
                  </div>
                  <Badge bg="light" text="dark">
                    Needs refresh
                  </Badge>
                </div>
              ))}
            </Stack>
          </Card.Body>
        </Card>

        <Card className="nested-card border-0 mt-3">
          <Card.Body>
            <h6 className="mb-3">Staff Workload</h6>
            <Stack gap={3}>
              {staffUsers.map((staffUser) => {
                const assignedIssues = activeIssues.filter((issue) => issue.assignedToId === staffUser.id);
                const urgentOwned = assignedIssues.filter(
                  (issue) => issue.alertLevel === "URGENT" || issue.status === "ESCALATED"
                ).length;
                const loadPercent = Math.round((assignedIssues.length / maxLoad) * 100);

                return (
                  <div key={staffUser.id}>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="fw-semibold">{staffUser.name}</span>
                      <span className="small text-secondary">
                        {assignedIssues.length} active • {urgentOwned} urgent
                      </span>
                    </div>
                    <ProgressBar now={loadPercent} className="workload-bar" />
                  </div>
                );
              })}
            </Stack>
          </Card.Body>
        </Card>
      </Card.Body>
    </Card>
  );
}

export default StaffOperationsPanel;
