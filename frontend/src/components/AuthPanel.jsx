import { Alert, Button, Card, Col, Form, Row } from "react-bootstrap";

function AuthPanel({
  authForm,
  authMode,
  error,
  onModeChange,
  onSubmit,
  setAuthForm,
  submitting
}) {
  return (
    <Card className="soft-card auth-card border-0 shadow-sm">
      <Card.Body className="p-4 p-lg-5">
        <div className="d-flex justify-content-between align-items-start mb-3 gap-3">
          <div>
            <p className="section-kicker mb-2">Authentication & User Management</p>
            <h2 className="mb-1">{authMode === "register" ? "Create Account" : "Sign In"}</h2>
            <p className="text-secondary mb-0">
              Choose a role to open the correct feature set for residents, municipal staff, or community advocates.
            </p>
          </div>
          <Button variant="outline-secondary" onClick={onModeChange}>
            Switch to {authMode === "register" ? "login" : "register"}
          </Button>
        </div>

        {error ? <Alert variant="danger">{error}</Alert> : null}

        <Form onSubmit={onSubmit}>
          <Row className="g-3">
            {authMode === "register" ? (
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Name</Form.Label>
                  <Form.Control
                    value={authForm.name}
                    onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                    placeholder="Alex Morgan"
                  />
                </Form.Group>
              </Col>
            ) : null}
            <Col md={authMode === "register" ? 6 : 12}>
              <Form.Group>
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  placeholder="resident@civiccase.ca"
                />
              </Form.Group>
            </Col>
            <Col md={authMode === "register" ? 6 : 12}>
              <Form.Group>
                <Form.Label>Password</Form.Label>
                <Form.Control
                  type="password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder="********"
                />
              </Form.Group>
            </Col>
            {authMode === "register" ? (
              <>
                <Col md={3}>
                  <Form.Group>
                    <Form.Label>Role</Form.Label>
                    <Form.Select
                      value={authForm.role}
                      onChange={(event) => setAuthForm({ ...authForm, role: event.target.value })}
                    >
                      <option value="RESIDENT">Resident</option>
                      <option value="STAFF">Municipal Staff</option>
                      <option value="ADVOCATE">Community Advocate</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={9}>
                  <Form.Group>
                    <Form.Label>Department</Form.Label>
                    <Form.Control
                      value={authForm.department}
                      onChange={(event) => setAuthForm({ ...authForm, department: event.target.value })}
                      placeholder="Transportation Services"
                    />
                  </Form.Group>
                </Col>
              </>
            ) : null}
          </Row>

          <div className="d-grid mt-4">
            <Button type="submit" size="lg" disabled={submitting}>
              {authMode === "register" ? "Create account" : "Login"}
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}

export default AuthPanel;
