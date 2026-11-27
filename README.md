# ShopCare AI — E-Commerce Customer Support & Refund Platform

A full-stack e-commerce customer support and refund platform with multi-turn AI agent chat, BM25 policy retrieval, deterministic server-side refund validation (`₹5,000` escalation threshold), and a staff escalation review console.

---

## Architecture Diagram

```mermaid
flowchart LR
    U[Customer / Support Staff] -->|HTTPS / React SPA| FE[Frontend: React + Tailwind CSS]
    FE -->|REST + JWT Bearer| API[Backend: Node.js + Express]
    API -->|Knex.js| DB[(SQLite Local / PostgreSQL Docker)]
    API -->|Customer Chat| AG[AI Agent Orchestrator]
    AG -->|Live Mode| GEM[Google Gemini API]
    AG -->|Offline / Test Mode| MOCK[Deterministic Mock Agent]
    AG -->|Tool Calls| TOOLS[Server-Authorized Tools]
    TOOLS -->|BM25 Retrieval| POL[policies/return_policy.md]
    TOOLS -->|Eligibility + Idempotency + ₹5000 Cap| REF[Refund & Escalation Engine]
    REF -->|Persist Refunds, Escalations & Audit Events| DB
```

---

## Database Schema / ER Diagram

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ TICKETS : raises
    ORDERS ||--o{ TICKETS : "linked_to (optional)"
    TICKETS ||--o{ MESSAGES : contains
    ORDERS ||--o{ REFUNDS : has
    TICKETS ||--o{ REFUNDS : triggers
    TICKETS ||--o{ ESCALATIONS : escalates_to
    REFUNDS ||--o| ESCALATIONS : reviewed_via
    USERS ||--o{ AUDIT_EVENTS : performs
```

---

## Technology Choices & Justification

- **Frontend**: React (JavaScript `.jsx`) + Tailwind CSS (bundled with Vite) for a responsive desktop/mobile UI.
- **Backend**: Node.js + Express with Zod payload validation, Helmet security headers, structured JSON logging (with secret/PII redaction), and Swagger/OpenAPI at `/api-docs`.
- **Database**: Knex.js supporting **SQLite** out of the box for zero-setup local evaluation and **PostgreSQL** in `docker-compose.yml` via `DATABASE_URL`.
- **AI Agent**: Custom tool-calling orchestrator (no heavy framework lock-in) supporting **Google Gemini API** (`GEMINI_API_KEY`) for live multi-turn tool calling and a **deterministic mock adapter** when `GEMINI_API_KEY` is omitted or during `vitest` runs.
- **Policy RAG**: Pure-JS **BM25 keyword retrieval** over the inspectable local document `backend/policies/return_policy.md` (fast, deterministic, zero external vector DB downloads).

---

## Prerequisites

- **Node.js** v20+ (tested on Node v24.13.1)
- *(Optional)* **Docker & Docker Compose** for containerized PostgreSQL + full-stack run
- *(Optional)* **Google Gemini API Key** (`GEMINI_API_KEY`) for live LLM responses (works offline without a key using the deterministic mock agent)

---

## Environment Variables

Copy `.env.example` to `.env` in the repository root and update values as needed:

| Variable | Default / Example | Purpose |
| :--- | :--- | :--- |
| `PORT` | `4000` | Backend HTTP port |
| `JWT_SECRET` | `replace-with-a-long-random-secret-string` | Secret key used to sign JWT tokens |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `DB_CLIENT` | `sqlite3` (local) / `pg` (Docker) | Knex database client |
| `SQLITE_FILENAME` | `./data/support.db` | Local SQLite database file path |
| `DATABASE_URL` | *(empty locally)* | PostgreSQL connection string for Docker/prod |
| `GEMINI_API_KEY` | *(optional)* | Google Gemini API key; leave empty for mock agent |
| `GEMINI_MODEL` | `gemini-flash-lite-latest` | Gemini model name |
| `VITE_API_BASE_URL` | `http://localhost:4000/api` | Backend API URL for frontend |

---

## Local Setup & Run Instructions (Without Docker)

> **Windows PowerShell Note**: If `npm` is blocked by PowerShell execution policy, use `npm.cmd` instead of `npm` (e.g., `npm.cmd install`, `npm.cmd start`).

### 1. Configure Environment
- **macOS / Linux**:
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell**:
  ```powershell
  Copy-Item .env.example .env
  ```
*(Optionally add your `GEMINI_API_KEY` inside `.env`.)*

### 2. Initialize Database & Start Backend (Terminal 1)
```bash
cd backend
npm install
npm run migrate
npm run seed
npm start
```
- Backend API: `http://localhost:4000`
- Health Check: `http://localhost:4000/api/health`
- Swagger / OpenAPI UI: `http://localhost:4000/api-docs`
- OpenAPI JSON: `http://localhost:4000/api/openapi.json` (also exported at [`docs/openapi.json`](docs/openapi.json))

### 3. Start Frontend (Terminal 2)
```bash
cd frontend
npm install
npm run dev
```
- Frontend App: `http://localhost:5173`

---

## Docker Compose Run (PostgreSQL + Backend + Frontend)

```bash
# Docker Compose v2 (recommended)
docker compose up --build

# Or for older Docker installations (Compose v1)
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`
- Swagger UI: `http://localhost:4000/api-docs`
- PostgreSQL: `localhost:5433` (`support_db`, mapped to container port `5432` to avoid conflicts with local PostgreSQL)

### Docker Troubleshooting
- **`unknown flag: --build`**: Make sure to include `compose` (`docker compose up --build`, or `docker-compose up --build` on older Docker v1).
- **`bind: address already in use` on port `5432` / `4000` / `5173`**: Another local service (like a local PostgreSQL server) is already using that port. Host Postgres is mapped to `5433` by default via `POSTGRES_PORT` (override in `.env` if needed).

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@demo.com` | `DemoPass123!` |
| Other Customer (isolation test) | `other@demo.com` | `DemoPass123!` |
| Support Agent / Admin | `agent@demo.com` | `AgentPass123!` |

---

## Running Automated Tests

```bash
cd backend
npm test
```
Runs all 11 automated tests covering: BM25 policy retrieval, auth & cross-customer access control, ticket creation & conversation persistence, missing order ID clarification, eligible refund, expired return window, `> ₹5,000` escalation + staff review, duplicate idempotency protection, prompt injection resistance, off-topic/coding refusal guardrail, and DB/API failure handling.

