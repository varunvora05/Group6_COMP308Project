import { useState } from "react";
import { Alert, Badge, Button, Card, Col, Form, Row } from "react-bootstrap";

function IssueFormPanel({ issueForm, setIssueForm, onSubmit, submitting }) {
  const [geoMessage, setGeoMessage] = useState("");

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setIssueForm({
        ...issueForm,
        photoUrl: typeof reader.result === "string" ? reader.result : ""
      });
    };
    reader.readAsDataURL(file);
  }

  function captureLocation() {
    if (!navigator.geolocation) {
      setGeoMessage("Geolocation is not supported in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIssueForm({
          ...issueForm,
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6))
        });
        setGeoMessage("Current coordinates added to the report.");
      },
      () => {
        setGeoMessage("Unable to retrieve your location.");
      }
    );
  }

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="section-kicker mb-1">Issue Reporting & Tracking</p>
            <h4 className="mb-0">Report a Local Issue</h4>
          </div>
          {issueForm.latitude && issueForm.longitude ? (
            <Badge bg="info">
              {issueForm.latitude}, {issueForm.longitude}
            </Badge>
          ) : null}
        </div>

        {geoMessage ? <Alert variant="info">{geoMessage}</Alert> : null}

        <Form onSubmit={onSubmit}>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>Title</Form.Label>
                <Form.Control
                  value={issueForm.title}
                  onChange={(event) => setIssueForm({ ...issueForm, title: event.target.value })}
                  placeholder="Flooded sidewalk near school entrance"
                />
              </Form.Group>
            </Col>
            <Col md={12}>
              <Form.Group>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  value={issueForm.description}
                  onChange={(event) => setIssueForm({ ...issueForm, description: event.target.value })}
                  placeholder="Explain the problem, urgency, and who is affected."
                />
              </Form.Group>
            </Col>
            <Col md={7}>
              <Form.Group>
                <Form.Label>Street Address / Landmark</Form.Label>
                <Form.Control
                  value={issueForm.location}
                  onChange={(event) => setIssueForm({ ...issueForm, location: event.target.value })}
                  placeholder="123 Main St"
                />
              </Form.Group>
            </Col>
            <Col md={5}>
              <Form.Group>
                <Form.Label>Neighborhood</Form.Label>
                <Form.Control
                  value={issueForm.neighborhood}
                  onChange={(event) => setIssueForm({ ...issueForm, neighborhood: event.target.value })}
                  placeholder="Scarborough Village"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Photo URL</Form.Label>
                <Form.Control
                  value={typeof issueForm.photoUrl === "string" && issueForm.photoUrl.startsWith("data:") ? "" : issueForm.photoUrl}
                  onChange={(event) => setIssueForm({ ...issueForm, photoUrl: event.target.value })}
                  placeholder="https://example.com/photo.jpg"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Upload Photo</Form.Label>
                <Form.Control type="file" accept="image/*" onChange={handleFileChange} />
              </Form.Group>
            </Col>
          </Row>

          <div className="d-flex flex-wrap gap-2 mt-3">
            <Button variant="outline-primary" type="button" onClick={captureLocation}>
              Use my geotag
            </Button>
            <Button type="submit" disabled={submitting}>
              Submit issue
            </Button>
          </div>

          {issueForm.photoUrl ? (
            <div className="photo-preview-wrap mt-3">
              <img src={issueForm.photoUrl} alt="Issue preview" className="photo-preview" />
            </div>
          ) : null}
        </Form>
      </Card.Body>
    </Card>
  );
}

export default IssueFormPanel;
