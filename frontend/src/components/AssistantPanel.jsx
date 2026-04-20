import { Button, Card, Form, ListGroup } from "react-bootstrap";

function AssistantPanel({
  chatQuestion,
  chatResponse,
  onSubmit,
  setChatQuestion,
  submitting
}) {
  const quickPrompts = [
    "What urgent safety issues need immediate attention?",
    "What trends are happening in the city right now?",
    "What should staff prioritize this week?"
  ];

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="mb-3">
          <p className="section-kicker mb-1">Agentic Chatbot</p>
          <h4 className="mb-0">Civic AI Assistant</h4>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {quickPrompts.map((prompt) => (
            <Button key={prompt} variant="outline-secondary" size="sm" onClick={() => setChatQuestion(prompt)}>
              {prompt}
            </Button>
          ))}
        </div>

        <Form onSubmit={onSubmit}>
          <div className="d-flex flex-column gap-2">
            <Form.Control
              value={chatQuestion}
              onChange={(event) => setChatQuestion(event.target.value)}
              placeholder="Ask about open issues, trends, safety alerts, or staff priorities."
            />
            <Button type="submit" disabled={submitting}>
              Ask AI
            </Button>
          </div>
        </Form>

        {chatResponse ? (
          <div className="chat-answer mt-3">
            <p className="mb-2">{chatResponse.answer}</p>
            <ListGroup variant="flush">
              {chatResponse.suggestedActions.map((action) => (
                <ListGroup.Item key={action} className="px-0">
                  {action}
                </ListGroup.Item>
              ))}
            </ListGroup>
          </div>
        ) : null}
      </Card.Body>
    </Card>
  );
}

export default AssistantPanel;
