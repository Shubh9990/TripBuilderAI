import { Component, useEffect, useRef, useState } from "react";
import { Markdown } from "./Markdown";
import { Icon, PATHS } from "./Icon";
import { planAsMarkdown } from "../lib/text";
import { Logo } from "./Logo";
import { downloadPlanPdf } from "../lib/pdf";

/* ---------- user bubble ---------- */

function UserMessage({ text, summary }) {
  if (summary && summary.length) {
    return (
      <div className="msg msg-user">
        <div className="bubble-user bubble-trip">
          <div className="trip-chips">
            {summary.map((chip) => <span key={chip} className="trip-chip">{chip}</span>)}
          </div>
          <details>
            <summary>View full request</summary>
            <pre>{text}</pre>
          </details>
        </div>
      </div>
    );
  }
  return (
    <div className="msg msg-user">
      <div className="bubble-user">{text}</div>
    </div>
  );
}

/* ---------- final plan ---------- */

function ToolButton({ label, d, onClick, disabled }) {
  return (
    <button className="icon-btn sm" type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled}>
      <Icon d={d} />
    </button>
  );
}

function ResultCard({ result, onToast }) {
  const copy = () => {
    if (!navigator.clipboard?.writeText) return onToast("Clipboard not available");
    navigator.clipboard.writeText(planAsMarkdown(result)).then(
      () => onToast("Plan copied to clipboard"),
      () => onToast("Could not copy")
    );
  };

  const [exporting, setExporting] = useState(false);

  const download = async () => {
    if (exporting) return;
    setExporting(true);
    onToast("Preparing PDF…");
    try {
      await downloadPlanPdf(result);
      onToast("PDF downloaded");
    } catch (err) {
      console.error("PDF export failed", err);
      onToast("Could not create the PDF");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="msg">
      <article className="card">
        <div className="card-head">
          <div className="card-avatar"><Logo /></div>
          <div className="card-title">
            <strong>TripBuilderAI</strong>
            <small>Plan ready</small>
          </div>
          <div className="card-tools">
            <ToolButton label="Copy plan" d={PATHS.copy} onClick={copy} />
            <ToolButton label="Download as PDF" d={PATHS.download} onClick={download} disabled={exporting} />
            <ToolButton label="Print" d={PATHS.print} onClick={() => window.print()} />
          </div>
        </div>
        {/* The per-agent flight / hotel / weather / itinerary payloads still
            come back in the response and feed this answer. */}
        <div className="card-body">
          <Markdown source={result.answer} emptyText="The agent returned an empty response." />
        </div>
      </article>
    </div>
  );
}

/* ---------- errors ---------- */

const ERROR_COPY = {
  server: {
    title: "The planner could not finish",
    detail: "The request reached the server but the agent run failed. Check the backend (uvicorn) terminal for the full traceback.",
  },
  network: {
    title: "Could not reach the server",
    detail: "The request never completed. Check that the FastAPI backend is still running on port 8000.",
  },
  render: {
    title: "The plan came back, but could not be displayed",
    detail: "The agents returned data in an unexpected shape. This is a frontend issue, not an agent failure.",
  },
  setup: {
    title: "Missing credentials",
    detail: "Add the missing keys to backend/.env and restart the backend.",
  },
};

function ErrorCard({ message, kind = "server" }) {
  const copy = ERROR_COPY[kind] || ERROR_COPY.server;
  return (
    <div className="msg">
      <article className="card error-card">
        <div className="error-body">
          <Icon d={PATHS.warning} className="error-ico" />
          <div>
            <strong>{copy.title}</strong>
            <p>{copy.detail}</p>
            <code>{message}</code>
          </div>
        </div>
      </article>
    </div>
  );
}

/* ---------- loading bar ---------- */

/* The backend answers once at the end, so these weights are an estimate of
   how long each stage takes - the label is indicative, not a live feed. */
const PHASES = [
  { label: "Working out how to get there", weight: 0.22 },
  { label: "Searching hotels", weight: 0.18 },
  { label: "Checking the weather", weight: 0.14 },
  { label: "Building your itinerary", weight: 0.23 },
  { label: "Writing your final plan", weight: 0.23 },
];
const ESTIMATED_MS = 55000;

function ProgressCard() {
  const started = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setElapsed(Date.now() - started.current), 250);
    return () => clearInterval(id);
  }, []);

  // creep towards 97% so the bar never claims to be finished early
  const ratio = Math.min(elapsed / ESTIMATED_MS, 0.97);
  let acc = 0;
  let phase = PHASES[PHASES.length - 1];
  for (const p of PHASES) {
    acc += p.weight;
    if (ratio < acc) { phase = p; break; }
  }

  return (
    <div className="msg">
      <article className="card progress-card">
        <div className="progress-head">
          <span className="progress-label">{phase.label}</span>
          <span className="progress-meta">
            <b>{Math.round(ratio * 100)}%</b>
            <span className="progress-sep">·</span>
            <span>{Math.floor(elapsed / 1000)}s</span>
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: (ratio * 100).toFixed(1) + "%" }} />
        </div>
      </article>
    </div>
  );
}

/* A rendering bug in a plan must not be reported as an agent failure. */
class ResultBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error("ResultCard failed", error, this.props.result);
  }
  render() {
    if (this.state.error) {
      return <ErrorCard kind="render" message={this.state.error.message || String(this.state.error)} />;
    }
    return this.props.children;
  }
}

/* ---------- list ---------- */

export function Messages({ items, onToast }) {
  return (
    <div className="messages">
      {items.map((m) => {
        switch (m.type) {
          case "user":
            return <UserMessage key={m.id} text={m.text} summary={m.summary} />;
          case "result":
            return (
              <ResultBoundary key={m.id} result={m.result}>
                <ResultCard result={m.result} onToast={onToast} />
              </ResultBoundary>
            );
          case "error":
            return <ErrorCard key={m.id} message={m.message} kind={m.kind} />;
          case "pending":
            return <ProgressCard key={m.id} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
