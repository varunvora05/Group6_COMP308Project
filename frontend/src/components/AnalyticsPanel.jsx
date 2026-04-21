import { Badge, Card, Col, ListGroup, Row, Table } from "react-bootstrap";

function severityVariant(severity) {
  if (severity === "HIGH") {
    return "danger";
  }

  if (severity === "LOW") {
    return "success";
  }

  return "warning";
}

function AnalyticsPanel({ summary, urgentAlerts }) {
  const maxHotspotCount = Math.max(1, ...(summary?.hotspots || []).map((spot) => spot.count));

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
          <Col xs={12}>
            <Card className="nested-card border-0">
              <Card.Body>
                <h6 className="mb-3">Backlog Tracking</h6>
                <div className="analytics-metric-grid">
                  {(summary?.backlogMetrics || []).map((metric) => (
                    <div key={metric.label} className="analytics-metric">
                      <div className="small text-secondary">{metric.label}</div>
                      <div className="display-6 fw-semibold">{metric.count}</div>
                      <div className="small text-secondary">{metric.detail}</div>
                    </div>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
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
                <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
                  <h6 className="mb-0">Neighborhood Heatmap</h6>
                  <span className="small text-secondary">Intensity is based on report volume.</span>
                </div>
                <div className="heatmap-list">
                  {(summary?.hotspots || []).map((spot) => (
                    <div key={spot.label} className="heatmap-item">
                      <div className="d-flex justify-content-between gap-3">
                        <div>
                          <div className="fw-semibold">{spot.label}</div>
                          <div className="small text-secondary">
                            {spot.latitude && spot.longitude
                              ? `${spot.latitude}, ${spot.longitude}`
                              : "Address-only hotspot"}
                          </div>
                        </div>
                        <div className="fw-semibold">{spot.count}</div>
                      </div>
                      <div className="heatmap-bar-track">
                        <div
                          className="heatmap-bar-fill"
                          style={{ width: `${Math.max(18, (spot.count / maxHotspotCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12}>
            <Card className="nested-card border-0">
              <Card.Body>
                <h6 className="mb-3">AI Trend Detection</h6>
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>Signal</th>
                      <th>Severity</th>
                      <th>Related</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(summary?.trendSignals || []).map((signal) => (
                      <tr key={`${signal.title}-${signal.relatedLabel || "general"}`}>
                        <td>
                          <div className="fw-semibold">{signal.title}</div>
                          <div className="small text-secondary">{signal.description}</div>
                        </td>
                        <td>
                          <Badge bg={severityVariant(signal.severity)} text={signal.severity === "MEDIUM" ? "dark" : "light"}>
                            {signal.severity}
                          </Badge>
                        </td>
                        <td>{signal.relatedLabel || "System-wide"}</td>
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
