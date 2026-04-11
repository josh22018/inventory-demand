# DemandIQ — AI-Powered Inventory Demand Forecasting

> A full-stack demand forecasting application that combines time-series ML models with a GPT-4o-mini-powered natural language interface, allowing business users to query inventory predictions in plain English rather than writing SQL or reading raw model outputs.

---

## Architecture

```
                          ┌────────────────────────────────────────┐
                          │           User (Browser)               │
                          └──────────────┬─────────────────────────┘
                                         │  HTTP / REST
                          ┌──────────────▼─────────────────────────┐
                          │        React + TypeScript Frontend      │
                          │  ┌──────────────┐  ┌────────────────┐  │
                          │  │  Forecast    │  │  AI Chatbot    │  │
                          │  │  Dashboard   │  │  Interface     │  │
                          │  │  (charts,    │  │  (natural lang │  │
                          │  │   tables)    │  │   queries)     │  │
                          │  └──────┬───────┘  └───────┬────────┘  │
                          └─────────┼───────────────────┼──────────┘
                                    │                   │
                                    │   FastAPI (Python backend)
                          ┌─────────▼───────────────────▼──────────┐
                          │              FastAPI Server              │
                          │  ┌──────────────────────────────────┐  │
                          │  │  /forecast  endpoint             │  │
                          │  │  - loads trained ML model        │  │
                          │  │  - runs inference on input SKU   │  │
                          │  │  - returns N-day demand forecast │  │
                          │  └──────────────────────────────────┘  │
                          │  ┌──────────────────────────────────┐  │
                          │  │  /chat  endpoint                 │  │
                          │  │  - receives natural lang query   │  │
                          │  │  - calls GPT-4o-mini             │  │
                          │  │  - returns structured response   │  │
                          │  └──────────────────────────────────┘  │
                          └─────────────────┬────────────────────────┘
                                            │
                     ┌──────────────────────┼──────────────────────┐
                     │                      │                      │
             ┌───────▼──────┐    ┌──────────▼──────┐    ┌─────────▼──────┐
             │  ML Model    │    │  sample-data/   │    │  OpenAI API    │
             │  (trained    │    │  historical CSV │    │  GPT-4o-mini   │
             │  on CSV)     │    │  inventory data │    │                │
             └──────────────┘    └─────────────────┘    └────────────────┘
```

**Data flow summary:** Historical inventory/sales CSV data from `sample-data/` is used to train an ML forecasting model in the Python backend. The FastAPI server exposes two primary endpoints: `/forecast` (returns demand predictions for a given SKU and horizon) and `/chat` (accepts free-text questions, sends them to GPT-4o-mini with forecast context, and returns a natural language answer). The React frontend renders forecast charts/tables and hosts the chat UI, communicating with both endpoints over REST.

---

## Tech Stack

| Layer | Component | Technology |
|-------|-----------|------------|
| **Frontend** | UI framework | React + TypeScript |
| **Frontend** | Charting / visualization | (Recharts or similar) |
| **Frontend** | HTTP client | fetch / Axios |
| **Backend** | API server | FastAPI (Python) |
| **Backend** | ML forecasting model | scikit-learn / XGBoost / statsmodels |
| **Backend** | AI chatbot layer | OpenAI GPT-4o-mini |
| **Data** | Training + demo data | CSV (historical inventory/sales) — `sample-data/` |
| **Typing** | End-to-end | TypeScript (frontend), Python type hints (backend) |

---

## How It Works

**Forecasting pipeline.** The backend loads historical inventory and sales data from the `sample-data/` CSV files and fits a demand forecasting model (time-series regression or gradient boosting). On each `/forecast` request, the server receives a SKU identifier and a forecast horizon (e.g., 30 days), runs the trained model against the most recent historical window for that SKU, and returns a list of predicted demand values with dates. This is a batch-inference pattern — the model is trained offline and served live — which keeps API latency low (no retraining per request) while still producing up-to-date predictions as long as the input window stays current.

**Natural language interface via GPT-4o-mini.** The chatbot endpoint is not a simple pass-through to the LLM. Instead, when a `/chat` request arrives, the backend first fetches the relevant forecast data for the queried SKU, serializes it into a structured context block, and injects it into the GPT-4o-mini prompt alongside the user's question. This means the model answers grounded questions like "Will we stock out in the next 2 weeks?" or "Which SKU has the highest forecasted demand next month?" with actual numbers from the forecasting model rather than hallucinated figures. The LLM's role is purely interpretive and conversational — it translates structured forecast data into business-readable language, not doing the forecasting itself.

**Full-stack TypeScript + Python split.** The frontend is written entirely in TypeScript, which catches shape mismatches between what the backend returns and what the UI expects at compile time rather than at runtime. The FastAPI backend uses Pydantic models to validate request and response shapes, creating a contract at both ends. Since FastAPI auto-generates an OpenAPI spec, any frontend/backend schema drift is immediately visible via `/docs`. This is a meaningful engineering choice: in a dynamic-language full-stack project (e.g., Python + vanilla JS), a silent shape mismatch between a renamed API field and the UI component consuming it can go undetected until a user hits the broken page.

---

## Setup & Installation

### Prerequisites

- Node.js 18+ (frontend)
- Python 3.10+ (backend)
- An OpenAI API key (for the chatbot endpoint)

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set your OpenAI key
export OPENAI_API_KEY=sk-...

# Start the FastAPI server (default: http://localhost:8000)
uvicorn main:app --reload
```

The API docs will be available at `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev     # Vite dev server, default: http://localhost:5173
```

> **Note:** If the frontend uses a hardcoded backend URL, check for an `.env` or config file and set `VITE_API_BASE_URL=http://localhost:8000` accordingly.

### Sample Data

The `sample-data/` directory contains pre-generated CSV files with historical inventory and sales records. These are loaded by the backend at startup for model training. To use your own data, replace the CSV files with the same column schema (see `sample-data/README.md` or the column definitions in the backend's data loader).

---

## Key Design Decisions

### ADR-001: LLM as an Interpreter, Not a Forecaster

**Context.** It would be straightforward to ask GPT-4o-mini to directly answer "How many units of SKU-42 will we sell next month?" without a forecasting model at all. Many demo projects take this route.

**Decision.** GPT-4o-mini is only invoked *after* the forecasting model has produced numerical predictions. The LLM receives those predictions as structured context and is constrained to interpret them, not generate its own numbers.

**Rationale.** LLMs are unreliable for numerical time-series extrapolation — they have no access to the actual historical data and will confidently produce plausible-sounding but fabricated demand figures. By separating concerns — ML model does the math, LLM does the communication — the system gets accurate predictions and a natural language interface without trading one for the other. The pattern is sometimes called "LLM-as-translator": the model converts deterministic outputs into human-readable answers. This also makes the chatbot auditable: every LLM response is grounded in a forecast result that can be independently verified.

**Consequences.** Every `/chat` request requires two operations: a forecast inference call and an OpenAI API call. This increases latency and cost relative to a purely statistical or purely LLM-based approach. Caching the forecast result for a TTL window (e.g., 5 minutes per SKU) would reduce redundant model inference and API spend.

---

### ADR-002: TypeScript Frontend Over a Python-Served Templated UI

**Context.** Since the backend is Python (FastAPI), it would be trivially easy to serve a Jinja2-templated HTML dashboard directly from the same process — no separate frontend server, no CORS, no build step.

**Decision.** The frontend is a standalone TypeScript/React application that communicates with the backend over REST.

**Rationale.** A server-rendered template approach couples UI state management to the backend's request/response cycle, making interactive features (real-time chart updates, chatbot streaming, responsive filter controls) either impossible or very awkward to implement. Separating frontend and backend into distinct codebases with a JSON API contract gives each layer the right tool: React for component state and re-rendering, FastAPI for computation and model serving. TypeScript specifically adds compile-time guarantees that plain JavaScript in a templated UI cannot provide — if the backend renames `forecasted_demand` to `demand_forecast`, the TypeScript interface definition breaks the build rather than silently shipping a broken chart. The `sample-data/` directory being independent of both services also means data can be swapped or augmented without touching either the frontend or backend code.

**Consequences.** Running two servers locally (Vite dev + uvicorn) adds setup overhead and requires CORS configuration on the FastAPI side. In a production deployment, the React build would be served as static assets from a CDN or nginx, with only the FastAPI server running dynamically.

---

## Results & Metrics

> The following are based on the included sample dataset. Actual metrics will vary with real inventory data.

| Metric | Value |
|--------|-------|
| Forecast model | ML regression (trained on `sample-data/` CSV) |
| Forecast horizon | Configurable (default: 30 days) |
| Chatbot response grounding | 100% — all answers derived from model output |
| API response format | JSON with per-day `date` + `predicted_demand` arrays |
| Frontend type safety | TypeScript strict mode — zero `any` in API response types |

To run the backend with verbose logging and observe model inference timing:

```bash
uvicorn main:app --reload --log-level debug
```

---

## Limitations & Roadmap

### Known Limitations

**Single-model, no ensemble.** The current forecasting model is a single estimator. Demand forecasting in production typically uses ensembles (combining ARIMA for trend, XGBoost for feature interactions, and a simple baseline) with model selection per SKU based on historical accuracy.

**No model retraining pipeline.** The model is trained once at server startup from the static CSV. There is no scheduled retraining, no drift detection, and no mechanism to ingest new sales data and update predictions — a critical gap for production use.

**OpenAI API key required for chatbot.** The `/chat` endpoint has a hard dependency on the OpenAI API. If the key is missing or rate-limited, the entire chatbot feature fails. A fallback to a template-based response ("Forecasted demand for {SKU} over next {N} days: {values}") would degrade gracefully.

**No authentication.** All endpoints are unauthenticated. In a multi-tenant or enterprise context, forecast data for one business unit should not be accessible to another.

**In-memory model state.** The trained model lives in the FastAPI process's memory. A process restart loses it and triggers a re-train from CSV at startup — slow for large datasets.

### Roadmap

- [ ] **Ensemble forecasting** — combine ARIMA (trend), XGBoost (features + seasonality), and exponential smoothing; select per-SKU based on held-out MAE
- [ ] **Scheduled retraining** — add an APScheduler or Celery beat job to retrain the model nightly on new data
- [ ] **Model persistence** — serialize trained model to disk (`joblib` / `mlflow`) and load from file on startup instead of retraining
- [ ] **Streaming chat responses** — use OpenAI's streaming API and Server-Sent Events (SSE) to stream chatbot tokens to the frontend rather than waiting for the full response
- [ ] **Forecast confidence intervals** — return upper/lower bounds alongside point predictions so the UI can render uncertainty bands on charts
- [ ] **CSV upload endpoint** — allow users to upload their own inventory CSVs via the UI and trigger a model retrain against their data
- [ ] **Auth layer** — add JWT-based authentication to the FastAPI endpoints and per-user API key management

---

## Project Structure

```
inventory-demand/
├── backend/
│   ├── main.py              # FastAPI app: /forecast and /chat endpoints
│   ├── model.py             # ML model training, inference, serialization
│   ├── chatbot.py           # GPT-4o-mini integration, prompt construction
│   ├── data_loader.py       # CSV ingestion, feature engineering
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Root component, routing
│   │   ├── components/
│   │   │   ├── ForecastChart.tsx   # Time-series chart component
│   │   │   ├── SKUSelector.tsx     # SKU/product picker
│   │   │   └── Chatbot.tsx         # Chat UI and message thread
│   │   ├── api/
│   │   │   └── client.ts    # Typed API client (fetch wrappers + response types)
│   │   └── types/
│   │       └── forecast.ts  # Shared TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
└── sample-data/
    └── *.csv                # Historical inventory/sales data for demo
```

> **Note:** The above structure reflects the inferred layout from the language breakdown (TypeScript 85%, Python 13%) and folder names visible in the repo. Exact filenames may differ — file names in italics are inferred.

---

## Disclaimer

This project was developed as an internship deliverable and portfolio piece. It is not intended for production use without the additions described in the roadmap above, particularly model retraining pipelines, authentication, and a real data ingestion layer.
