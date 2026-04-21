# CivicCase

AI-powered local issue tracker for Canadian municipalities. Residents can report local issues, municipal staff can triage and manage them, and community activists can support engagement. The app uses a React frontend, a GraphQL gateway with Apollo Server + Express, MongoDB, and AI workflows powered by LangGraph + Gemini.

## Tech Stack

- Frontend: React 19 + Vite + React Bootstrap
- Backend: Node.js + Express + Apollo Server GraphQL
- Database: MongoDB + Mongoose
- Authentication: JWT
- AI: LangGraph + Gemini
- Architecture: GraphQL gateway with 3 backend microservices

## Project Features

- User registration and login with JWT
- Resident issue reporting with geotag and photo support
- Issue tracking and status updates
- Notifications and urgent alerts
- Municipal staff dashboard for triage and issue management
- Analytics dashboard with trends, hotspots, and backlog insights
- Agentic chatbot for safety alerts, open issues, resolved issues, and trends
- Community engagement with comments, upvotes, and volunteer support
- Responsive UI built with React Bootstrap

## Backend Microservices

- Auth service: registration, login, user lookup
- Issue service: issue creation, updates, notifications, engagement actions
- Analytics service: AI classification, summarization, chatbot, trend analysis

## Civic Focus

The project focuses on municipal infrastructure and neighborhood safety issues such as flooding, potholes, broken streetlights, blocked roads, and safety hazards.

## How To Run

### Option 1: Run from the project root

1. Open a terminal in the project root.
2. Install root helper dependencies:

```bash
npm install
```

3. Install frontend and backend dependencies:

```bash
npm run install:all
```

4. Create `backend/.env` using `backend/.env.example`.
5. Start both apps:

```bash
npm run dev
```

### Option 2: Run services separately

Backend:

```bash
cd backend
npm install
npm start
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## Default Local URLs

- Frontend: `http://localhost:5173`
- GraphQL API: `http://localhost:4001/graphql`
- Auth service: `http://localhost:4002`
- Issue service: `http://localhost:4003`
- Analytics service: `http://localhost:4004`

## Environment Variables

Add the following values to `backend/.env`:

- `MONGO_URI`
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `PORT`
- `AUTH_SERVICE_PORT`
- `ISSUE_SERVICE_PORT`
- `ANALYTICS_SERVICE_PORT`

## Notes For Demonstration

- The chatbot is implemented with LangGraph + Gemini and supports safety-focused queries.
- The issue reporting flow supports location coordinates and image URLs or uploaded image previews.
- Community advocate functionality is presented in the UI as community activist features.

## Known Issue

- `npm run build` for the frontend currently fails because Vite is trying to emit `index.html` using an absolute `Y:/...` path. Development mode works, but this should be fixed before final submission if you want a clean production build.
