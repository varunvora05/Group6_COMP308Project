import { Badge, Card, ListGroup, Stack } from "react-bootstrap";

function AdvocateEngagementPanel({ issues, me }) {
  const supportedIssues = issues.filter((issue) => {
    const hasComment = (issue.comments || []).some((entry) => entry.userId === me?.id);
    const hasUpvote = (issue.upvotes || []).some((entry) => entry.userId === me?.id);
    const hasVolunteer = (issue.volunteers || []).some((entry) => entry.userId === me?.id);
    return hasComment || hasUpvote || hasVolunteer;
  });

  const urgentCommunityNeeds = issues
    .filter((issue) => issue.status !== "RESOLVED")
    .sort((left, right) => {
      const leftScore =
        (left.alertLevel === "URGENT" ? 3 : 0) +
        ((left.upvotes || []).length === 0 ? 2 : 0) +
        ((left.volunteers || []).length === 0 ? 1 : 0);
      const rightScore =
        (right.alertLevel === "URGENT" ? 3 : 0) +
        ((right.upvotes || []).length === 0 ? 2 : 0) +
        ((right.volunteers || []).length === 0 ? 1 : 0);

      return rightScore - leftScore;
    })
    .slice(0, 5);

  const volunteerOpenings = issues
    .filter(
      (issue) =>
        issue.status !== "RESOLVED" &&
        (issue.volunteers || []).length < 2 &&
        issue.alertLevel !== "NORMAL"
    )
    .slice(0, 4);

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="section-kicker mb-1">Community Activists</p>
            <h4 className="mb-0">Engagement Tools</h4>
          </div>
          <Badge bg="dark">{supportedIssues.length} issues you are supporting</Badge>
        </div>

        <div className="queue-grid">
          <Card className="nested-card border-0">
            <Card.Body>
              <h6 className="mb-2">Where Support Matters Most</h6>
              <ListGroup variant="flush">
                {urgentCommunityNeeds.length === 0 ? (
                  <ListGroup.Item className="px-0 text-secondary">
                    No open issues are waiting on community engagement right now.
                  </ListGroup.Item>
                ) : null}
                {urgentCommunityNeeds.map((issue) => (
                  <ListGroup.Item key={issue.id} className="px-0">
                    <div className="fw-semibold">{issue.title}</div>
                    <div className="small text-secondary">
                      {issue.location} • {(issue.upvotes || []).length} upvotes • {(issue.comments || []).length} comments
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>

          <Card className="nested-card border-0">
            <Card.Body>
              <h6 className="mb-2">Volunteer Coordination</h6>
              <Stack gap={2}>
                {volunteerOpenings.length === 0 ? (
                  <div className="text-secondary small">No active volunteer openings need extra coordination.</div>
                ) : null}
                {volunteerOpenings.map((issue) => (
                  <div key={issue.id} className="queue-row">
                    <div>
                      <div className="fw-semibold">{issue.title}</div>
                      <div className="small text-secondary">
                        {issue.neighborhood || issue.location} • {(issue.volunteers || []).length} volunteers
                      </div>
                    </div>
                    <Badge bg={issue.alertLevel === "URGENT" ? "danger" : "warning"} text={issue.alertLevel === "URGENT" ? "light" : "dark"}>
                      {issue.alertLevel}
                    </Badge>
                  </div>
                ))}
              </Stack>
            </Card.Body>
          </Card>
        </div>
      </Card.Body>
    </Card>
  );
}

export default AdvocateEngagementPanel;
