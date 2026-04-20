const express = require("express");
const { ApolloServer } = require("apollo-server-express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const connectDB = require("./config/db");
const { createAuthApp } = require("./microservices/authApp");
const { createIssueApp } = require("./microservices/issueApp");
const { createAnalyticsApp } = require("./microservices/analyticsApp");
const typeDefs = require("./schema/typeDefs");
const resolvers = require("./resolvers");

const startServer = async () => {
  const gatewayApp = express();

  gatewayApp.use(cors());

  await connectDB();

  createAuthApp().listen(process.env.AUTH_SERVICE_PORT || 4002);
  createIssueApp().listen(process.env.ISSUE_SERVICE_PORT || 4003);
  createAnalyticsApp().listen(process.env.ANALYTICS_SERVICE_PORT || 4004);

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: ({ req }) => {
      const token = req.headers.authorization?.replace("Bearer ", "");
      if (token) {
        try {
          const user = jwt.verify(token, process.env.JWT_SECRET);
          return { user };
        } catch (e) {
          // Invalid token
        }
      }
      return {};
    }
  });

  await server.start();
  server.applyMiddleware({ app: gatewayApp });

  gatewayApp.listen(process.env.PORT, () => {
    console.log(`Server running at http://localhost:${process.env.PORT}/graphql`);
  });
};

startServer();
