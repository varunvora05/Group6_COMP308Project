import { Badge, Card, Col, Row } from "react-bootstrap";

function StatsOverview({ summary, role, issues, me }) {
  const advocateSupportedIssues = issues.filter((issue) => {
    const hasComment = (issue.comments || []).some((entry) => entry.userId === me?.id);
    const hasUpvote = (issue.upvotes || []).some((entry) => entry.userId === me?.id);
    const hasVolunteer = (issue.volunteers || []).some((entry) => entry.userId === me?.id);
    return hasComment || hasUpvote || hasVolunteer;
  });

  const advocateComments = issues.reduce(
    (count, issue) =>
      count + (issue.comments || []).filter((entry) => entry.userId === me?.id).length,
    0
  );
  const advocateVolunteers = issues.reduce(
    (count, issue) =>
      count + (issue.volunteers || []).filter((entry) => entry.userId === me?.id).length,
    0
  );
  const triageNeededCount = issues.filter(
    (issue) => issue.status !== "RESOLVED" && (!issue.aiSummary || !issue.aiSuggestedAction)
  ).length;

  const stats =
    role === "ADVOCATE"
      ? [
          {
            label: "Issues Supported",
            value: advocateSupportedIssues.length,
            variant: "primary"
          },
          { label: "Comments Added", value: advocateComments, variant: "info" },
          { label: "Volunteer Offers", value: advocateVolunteers, variant: "success" },
          {
            label: "Urgent Causes",
            value: issues.filter((issue) => issue.alertLevel === "URGENT").length,
            variant: "danger"
          }
        ]
      : [
          { label: "Total Issues", value: summary?.totalIssues ?? 0, variant: "primary" },
          { label: "Open Issues", value: summary?.openIssues ?? 0, variant: "warning" },
          { label: "Needs AI Triage", value: triageNeededCount, variant: "dark" },
          { label: "Urgent Alerts", value: summary?.urgentIssues ?? 0, variant: "danger" }
        ];

  return (
    <Row className="g-3">
      {stats.map((item) => (
        <Col md={6} xl={3} key={item.label}>
          <Card className="soft-card border-0 shadow-sm h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="text-secondary">{item.label}</span>
                <Badge bg={item.variant}>{item.variant.toUpperCase()}</Badge>
              </div>
              <h2 className="display-6 mb-0">{item.value}</h2>
            </Card.Body>
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export default StatsOverview;
