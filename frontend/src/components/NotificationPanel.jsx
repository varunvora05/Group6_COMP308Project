import { Badge, Button, Card, ListGroup } from "react-bootstrap";

function formatRelativeDate(value) {
  if (!value) {
    return "Just now";
  }

  return new Date(value).toLocaleString();
}

function NotificationPanel({ notifications, onRead }) {
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <Card className="soft-card border-0 shadow-sm h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <p className="section-kicker mb-1">Notifications & Alerts</p>
            <h4 className="mb-0">Live Updates</h4>
          </div>
          <Badge bg={unreadCount ? "danger" : "secondary"}>{unreadCount} unread</Badge>
        </div>

        <ListGroup variant="flush">
          {notifications.length === 0 ? (
            <ListGroup.Item className="px-0 text-secondary">
              No notifications yet. New issue and status updates will appear here.
            </ListGroup.Item>
          ) : null}
          {notifications.map((notification) => (
            <ListGroup.Item key={notification.id} className="px-0">
              <div className="d-flex justify-content-between align-items-start gap-3">
                <div>
                  <div className="d-flex gap-2 align-items-center mb-1">
                    <strong>{notification.title}</strong>
                    {!notification.isRead ? <Badge bg="warning">New</Badge> : null}
                  </div>
                  <div className="text-secondary small mb-1">{notification.message}</div>
                  <div className="text-muted small">{formatRelativeDate(notification.createdAt)}</div>
                </div>
                {!notification.isRead ? (
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => onRead(notification.id)}
                  >
                    Mark read
                  </Button>
                ) : null}
              </div>
            </ListGroup.Item>
          ))}
        </ListGroup>
      </Card.Body>
    </Card>
  );
}

export default NotificationPanel;
