import { Badge, Card, Col, Row } from "react-bootstrap";

function StatsOverview({ summary }) {
  const stats = [
    { label: "Total Issues", value: summary?.totalIssues ?? 0, variant: "primary" },
    { label: "Open Issues", value: summary?.openIssues ?? 0, variant: "warning" },
    { label: "Resolved Issues", value: summary?.resolvedIssues ?? 0, variant: "success" },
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
