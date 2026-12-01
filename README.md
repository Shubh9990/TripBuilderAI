<p align="center"><img src="frontend/public/apple-touch-icon.png" width="84" alt="TripBuilderAI logo"></p>

<h1 align="center">TripBuilderAI</h1>

<p align="center">
  <img src="https://img.shields.io/badge/status-in%20progress-f59e0b.svg" alt="Status">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue.svg" alt="License"></a>
</p>

---

<p align="center"> A multi-agent AI travel planner. Describe the trip you want in
    plain English and get back flights, hotels, weather and a day-by-day
    itinerary — researched for you in about a minute.
    <br>
</p>

## 📝 Table of Contents

- [About](#about)
- [Project Structure](#structure)
- [Getting Started](#getting_started)
- [Usage](#usage)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Authors](#authors)
- [Acknowledgements](#acknowledgement)

## 🧐 About <a name = "about"></a>

Planning a trip usually means juggling half a dozen browser tabs — one for flights, another for hotels, a third for the weather, and a notes app where you try to fit it all into a sensible order. TripBuilderAI collapses that into a few quick questions. You describe the trip you want in your own words, the way you'd describe it to a friend — *"Plan a 10 day Europe trip from India in April, mid-range budget"* — and a team of AI specialists goes and researches it. One looks into flights, another finds places to stay, another checks what the weather will be doing while you're there. Their findings are then pulled together into a single plan you can actually act on, complete with a day-by-day schedule and a cost estimate. The result is a trip plan in about a minute, rather than an afternoon of research. Each part of the trip gets its own attention:

| | |
|---|---|
| ✈️ **Flights** | Likely airports, airlines on the route, typical duration and fare range |
| 🏨 **Hotels** | Accommodation options matched to your destination and budget |
| 🌤️ **Weather** | Current conditions and the forecast, with travel advice |
| 🗺️ **Itinerary** | A realistic day-by-day plan you can actually follow |
| 💰 **Budget** | An estimated breakdown of what the trip will cost |

Plans are saved as you go, so you can reopen a trip later and ask follow-up
questions without starting over.

## 🗂️ Project Structure <a name = "structure"></a>

The project is split into two independent apps:

```
TripBuilderAI/
├── backend/                 # FastAPI + LangGraph multi-agent API (Python)
│   ├── app.py               # FastAPI entry point - REST API only
│   ├── src/
│   │   ├── agents/          # flight, hotel, weather, itinerary, final agents
│   │   ├── graph/           # LangGraph graph, state and runner
│   │   ├── mcp_servers/     # MCP tool servers (weather, aviation, Tavily)
│   │   ├── clients/         # LLM, Redis cache, Postgres checkpointer
│   │   ├── config/          # settings + per-session credentials
│   │   └── api/             # session store + key validation
│   ├── pyproject.toml       # dependencies (uv)
│   ├── uv.lock
│   ├── requirements.txt     # same dependencies, for pip users
│   ├── .env.example         # copy to .env and fill in
│   └── Dockerfile
│
├── frontend/                # React 19 + Vite single-page app
│   ├── src/
│   │   ├── main.jsx         # React entry point
│   │   ├── App.jsx          # app state: config, messages, thread, sending
│   │   ├── components/      # Topbar, TripForm, PlaceInput, TransportPicker,
│   │   │                    # Composer, Messages, Markdown, Toast
│   │   ├── hooks/           # useTheme, useToast, useCredentialForm
│   │   ├── lib/             # api.js, tripPrompt.js (form -> request), pdf.js,
│   │   │                    # markdown.js, text.js
│   │   └── styles.css
│   ├── index.html
│   ├── vite.config.js       # dev server + proxy of /api -> FastAPI
│   ├── package.json
│   ├── .env.example
│   ├── Dockerfile + nginx.conf
│
├── docker-compose.yml       # backend + frontend + redis (+ optional postgres)
└── vercel.json              # deploy frontend/ on Vercel
```

**How the two talk to each other:** the React app calls `/api/...` on its own
origin. In development, the Vite dev server forwards those requests to FastAPI
on port 8000; in Docker, nginx does the same. The browser only ever sees one
origin, so the session cookie that carries your API keys works without any
CORS setup.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/config` | Which credentials are configured (never returns secrets) |
| `POST` | `/api/config` | Save Groq key / Postgres URL for this browser session |
| `DELETE` | `/api/config` | Drop session keys, fall back to `backend/.env` |
| `POST` | `/api/travel` | Run the agents: `{ "message": "...", "thread_id": null }` |
| `GET` | `/health` | Health check |
| `GET` | `/docs` | Interactive Swagger UI (FastAPI) |

## 🏁 Getting Started <a name = "getting_started"></a>

You run **two terminals**: one for the backend, one for the frontend.

### Prerequisites

- **Python 3.11+** and **[uv](https://docs.astral.sh/uv/)** (or plain `pip`)
- **Node.js 20.19+ or 22+** and **npm** (check with `node -v`)
- **A PostgreSQL database** — a free [Render](https://render.com/) or
  [Neon](https://neon.tech/) instance works, or the Docker one below
- **API keys** (all have free tiers):
  [Groq](https://console.groq.com/keys) ·
  [Tavily](https://tavily.com/) ·
  [AviationStack](https://aviationstack.com/) ·
  [OpenWeather](https://openweathermap.org/api)
- *(optional)* **Redis** for caching — the app works without it

Install uv if you don't have it:

```bash
# macOS / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
# Windows (PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

### Step 1 — Backend (FastAPI)

```bash
cd backend

# 1. create your env file
cp .env.example .env          # Windows: copy .env.example .env
```

Open `backend/.env` and fill in at least:

```dotenv
GROQ_API_KEY=gsk_...
DATABASE_URL=postgresql://user:password@host:5432/dbname
TAVILY_API_KEY=tvly-...
AVIATIONSTACK_API_KEY=...
OPENWEATHER_API_KEY=...
```

Then install dependencies and start the API:

```bash
# 2. install dependencies (creates backend/.venv)
uv sync

# 3. run the API on http://127.0.0.1:8000
uv run python app.py
```

<details>
<summary>Using pip instead of uv</summary>

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Note: the flight agent launches the AviationStack MCP server with `uvx`, so
uv still needs to be installed on your PATH even if you use pip for the rest.
</details>

Check it's alive:

- <http://127.0.0.1:8000/health> → `{"status":"ok", ...}`
- <http://127.0.0.1:8000/docs> → Swagger UI to try every endpoint

Leave this terminal running.

| Variable | Required | What it's for |
|---|:---:|---|
| `GROQ_API_KEY` | ✅ | Powers the AI planning |
| `DATABASE_URL` | ✅ | Saves trip conversations |
| `TAVILY_API_KEY` | ✅ | Hotel / destination search |
| `AVIATIONSTACK_API_KEY` | ✅ | Airport and airline information |
| `OPENWEATHER_API_KEY` | ✅ | Weather and forecasts |
| `GROQ_MODEL` | ❌ | Switch the AI model without editing code |
| `REDIS_URL` | ❌ | Cache for MCP calls — leave empty to run without |
| `CORS_ORIGINS` | ❌ | Only when the frontend is on a *different domain* in production |

### Step 2 — Frontend (React)

Open a **second terminal**:

```bash
cd frontend

# 1. install dependencies (first time only)
npm install

# 2. start the dev server on http://localhost:5173
npm run dev
```

Open **<http://localhost:5173>**. You should see the **"Where to next?"** trip
form. If the page says *Server isn't configured yet*, a key is missing from
`backend/.env` — add it and restart the backend. If it says *Can't reach the
server*, the backend isn't running.

If your backend runs somewhere other than `127.0.0.1:8000`, create
`frontend/.env`:

```dotenv
BACKEND_URL=http://127.0.0.1:8001
```

### Production build of the frontend

```bash
cd frontend
npm run build      # outputs static files to frontend/dist/
npm run preview    # serves dist/ on http://localhost:4173 (still proxies /api)
```

`dist/` is plain static files — host it anywhere (Vercel, Netlify, nginx) as
long as `/api/*` and `/health` are forwarded to the FastAPI server. If you
can't proxy, build with `VITE_API_URL=https://your-api.example.com npm run build`
and set `CORS_ORIGINS=https://your-frontend.example.com` in `backend/.env`
(the API must then be on HTTPS).

### Option B — Run everything with Docker

From the project root, after creating `backend/.env` as above:

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| React app (nginx) | <http://localhost:3000> |
| FastAPI | <http://localhost:8000/docs> |
| Redis | `localhost:6379` |

No Postgres yet? Start a local one too and set
`DATABASE_URL=postgresql://tripbuilderai:tripbuilderai@postgres:5432/tripbuilderai?sslmode=disable`
in `backend/.env`:

```bash
docker compose --profile local-db up --build
```

Stop with `Ctrl+C`, or `docker compose down`.

### Deploying

- **Backend** → Render (or any Docker host) using `backend/Dockerfile`, root
  directory `backend`.
- **Frontend** → Vercel using the root `vercel.json` (builds `frontend/`).
  Edit the two rewrite destinations so they point at your backend URL.

## 🎈 Usage <a name="usage"></a>

### Planning a trip

The home screen is a short **trip form**, so you don't have to write a prompt:

1. **Where** — origin and destination (start typing for suggestions)
2. **When** — departure date (optional), trip length, flexible dates
3. **Who's going** — solo, couple, family (with children), friends or business
4. **Budget** — budget level, an optional total amount and currency
5. **Travel style** — pace, type of stay, flight class, food preference,
   interests and any extra notes

Click **Plan my trip**. The form is turned into a detailed request for the
agents. Not sure where to start? Click an example card to pre-fill the form.

Prefer typing? The message box at the bottom still accepts free-form requests,
and after a plan arrives you use it for follow-ups ("make day 3 more relaxed").

A plan takes **30–90 seconds** to build; a progress bar shows the stage it's
likely on.

### Reading your plan

The agents' findings are combined into one plan card: flights, hotels, weather,
a day-by-day itinerary and a budget estimate.

### Saving, exporting and revisiting

- Ask follow-up questions on an open trip and it remembers the context
- Use the icons at the top of a result to **copy**, **download as PDF** or **print**
- Click **New trip** to start fresh
- Switch between **light and dark mode** with the sun/moon icon in the top bar

## 🤔 Troubleshooting <a name = "troubleshooting"></a>

<details>
<summary><b>The page loads but planning fails</b></summary>

If the page says *Can't reach the server*, the FastAPI backend isn't running — start it with `cd backend && uv run python app.py`.
Otherwise, check the backend terminal for the error.
</details>

<details>
<summary><b>An error says the model does not exist</b></summary>

AI providers retire models over time. List the ones your key can use:

```bash
curl -s https://api.groq.com/openai/v1/models \
  -H "Authorization: Bearer $GROQ_API_KEY"
```

Pick one from the list and set it as `GROQ_MODEL` in `backend/.env`.
</details>

<details>
<summary><b>An error says DATABASE_URL is missing</b></summary>

The app needs a PostgreSQL database to save your trips. Add a connection string
to `backend/.env` and restart the backend — see [Getting Started](#getting_started).
</details>

<details>
<summary><b><code>npm run dev</code> fails or shows a blank page</b></summary>

Vite 7 needs Node.js 20.19+ or 22+. Check with `node -v` and upgrade if needed,
then delete `frontend/node_modules` and run `npm install` again.
</details>

<details>
<summary><b>Port 8000 or 5173 is already in use</b></summary>

Backend: set `PORT=8001` in `backend/.env`, then set `BACKEND_URL=http://127.0.0.1:8001`
in `frontend/.env`. Frontend: `npm run dev -- --port 5174`.
</details>

<details>
<summary><b>Plans take a long time</b></summary>

This is expected. Several specialists research your trip in turn, and each step
involves live data and AI calls. 30–90 seconds is normal.
</details>

## 🤝 Contributing <a name = "contributing"></a>

Contributions are welcome. This project is actively being developed, so there's
plenty to pick up.

### Getting set up

1. **Fork** the repository and clone your fork
2. Follow [Getting Started](#getting_started) to install everything
3. Create a branch for your work:

```bash
git checkout -b feature/your-feature-name
```

### Making your changes

- Keep each pull request focused on one thing
- Match the style of the code around you
- Check the app still runs end to end before you open a pull request
- Never commit your `.env` file or any API keys

### Submitting your work

Commit with a message that says what changed and why:

```bash
git commit -m "Add support for multi-city trips"
```

Push to your fork:

```bash
git push origin feature/your-feature-name
```

Then open a **pull request** against `main` describing what you changed, why,
and how you tested it.

### Reporting bugs and suggesting ideas

Open an [issue](https://github.com/YOUR-USERNAME/TripBuilderAI/issues).
For bugs, include what you did, what you expected, what happened instead, and
any error output from the terminal.

## 🎉 Acknowledgements <a name = "acknowledgement"></a>

- Based on [TravelBrain](https://github.com/KalyanM45/TravelBrain-Multi-Agent-AI-Travel-Planner) by KalyanM45 (GPL-3.0), rebuilt with a React frontend and FastAPI backend
- [Groq](https://groq.com/) for fast AI inference
- [Tavily](https://tavily.com/), [AviationStack](https://aviationstack.com/) and
  [OpenWeather](https://openweathermap.org/) for the live travel data

---

Licensed under the **GNU General Public License v3.0**. See [LICENSE](LICENSE).
