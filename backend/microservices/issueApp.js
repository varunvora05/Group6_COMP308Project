const express = require("express");

const issueService = require("../services/issueService");
const notificationService = require("../services/notificationService");

function createIssueApp() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/issues", async (req, res) => {
    try {
      const issues = await issueService.listIssues(req.query, {
        id: req.query.requesterId,
        role: req.query.requesterRole
      });
      res.json({ issues });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/issues/:id", async (req, res) => {
    try {
      const issue = await issueService.getIssueById(req.params.id);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues", async (req, res) => {
    try {
      const issue = await issueService.createIssue(req.body.input, req.body.currentUser);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/issues/:id", async (req, res) => {
    try {
      const issue = await issueService.updateIssue(
        req.params.id,
        req.body.input,
        req.body.currentUser
      );
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues/:id/comments", async (req, res) => {
    try {
      const issue = await issueService.addComment(
        req.params.id,
        req.body.message,
        req.body.currentUser
      );
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues/:id/upvote", async (req, res) => {
    try {
      const issue = await issueService.toggleUpvote(req.params.id, req.body.currentUser);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues/:id/volunteer", async (req, res) => {
    try {
      const issue = await issueService.volunteerForIssue(
        req.params.id,
        req.body.note,
        req.body.currentUser
      );
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/alerts/urgent", async (_, res) => {
    try {
      const alerts = await issueService.getUrgentAlerts();
      res.json({ alerts });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/notifications", async (req, res) => {
    try {
      const notifications = await notificationService.listNotifications(
        {
          id: req.query.userId,
          role: req.query.role
        },
        req.query.unreadOnly === "true"
      );
      res.json({ notifications });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/notifications/:id/read", async (req, res) => {
    try {
      const notification = await notificationService.markNotificationRead(
        req.params.id,
        req.body.currentUser
      );
      res.json({ notification });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  return app;
}

module.exports = {
  createIssueApp
};
