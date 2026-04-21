const express = require("express");

const analyticsService = require("../services/analyticsService");

function createAnalyticsApp() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.post("/issues/:id/classify", async (req, res) => {
    try {
      const issue = await analyticsService.classifyIssue(req.params.id);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues/:id/summarize", async (req, res) => {
    try {
      const issue = await analyticsService.summarizeIssue(req.params.id);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/issues/:id/community-insights", async (req, res) => {
    try {
      const issue = await analyticsService.analyzeCommunityInsights(req.params.id);
      res.json({ issue });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/dashboard-summary", async (_, res) => {
    try {
      const summary = await analyticsService.getDashboardSummary();
      res.json({ summary });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/assistant/ask", async (req, res) => {
    try {
      const response = await analyticsService.askCivicAssistant(req.body.question);
      res.json({ response });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  return app;
}

module.exports = {
  createAnalyticsApp
};
