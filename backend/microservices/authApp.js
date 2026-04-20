const express = require("express");

const authService = require("../services/authService");
const { sanitizeUser } = require("../utils/auth");

function createAuthApp() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.post("/register", async (req, res) => {
    try {
      const payload = await authService.register(req.body);
      res.json(payload);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/login", async (req, res) => {
    try {
      const payload = await authService.login(req.body);
      res.json(payload);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/users/:id", async (req, res) => {
    try {
      const user = await authService.getUserById(req.params.id);
      res.json(user ? { user: sanitizeUser(user) } : { user: null });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/users", async (req, res) => {
    try {
      const users = await authService.listUsers(req.query.role);
      res.json({ users });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  return app;
}

module.exports = {
  createAuthApp
};
