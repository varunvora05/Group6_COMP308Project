import { Badge, Card, Col, ListGroup, Row, Table } from "react-bootstrap";

function AnalyticsPanel({ summary, urgentAlerts }) {
  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="section-kicker mb-1">Analytics & Administration</p>
            <h4 className="mb-0">Trend Insights</h4>
          </div>
          <Badge bg="dark">
            Avg. resolution {summary?.averageResolutionHours ?? 0}h
          </Badge>
        </div>

        <p className="text-secondary">{summary?.trendSummary || "No issue trends are available yet."}</p>

        <Row className="g-3">
          <Col lg={6}>
            <Card className="nested-card border-0">
              <Card.Body>
                <h6>Top Categories</h6>
                <ListGroup variant="flush">
                  {(summary?.topCategories || []).map((item) => (
                    <ListGroup.Item key={item.label} className="px-0">
                      <div className="d-flex justify-content-between">
                        <span>{item.label}</span>
                        <strong>{item.count}</strong>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card.Body>
            </Card>
          </Col>
          <Col lg={6}>
            <Card className="nested-card border-0">
              <Card.Body>
                <h6>Urgent Alerts</h6>
                <ListGroup variant="flush">
                  {urgentAlerts.length === 0 ? (
                    <ListGroup.Item className="px-0 text-secondary">
                      No urgent alerts right now.
                    </ListGroup.Item>
                  ) : null}
                  {urgentAlerts.map((issue) => (
                    <ListGroup.Item key={issue.id} className="px-0">
                      <div className="d-flex justify-content-between gap-3">
                        <span>{issue.title}</span>
                        <strong>{issue.location}</strong>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12}>
            <Card className="nested-card border-0">
              <Card.Body>
                <h6 className="mb-3">Neighborhood Hotspots</h6>
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>Area</th>
                      <th>Reports</th>
                      <th>Coordinates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(summary?.hotspots || []).map((spot) => (
                      <tr key={spot.label}>
                        <td>{spot.label}</td>
                        <td>{spot.count}</td>
                        <td>
                          {spot.latitude && spot.longitude
                            ? `${spot.latitude}, ${spot.longitude}`
                            : "Address-only hotspot"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
}

export default AnalyticsPanel;
