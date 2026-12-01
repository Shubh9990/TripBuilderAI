import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "./lib/api";
import { useTheme } from "./hooks/useTheme";
import { useToast } from "./hooks/useToast";
import { Topbar } from "./components/Topbar";
import { TripForm } from "./components/TripForm";
import { Messages } from "./components/Messages";
import { Composer } from "./components/Composer";
import { Toast } from "./components/Toast";

let nextId = 1;
const uid = () => nextId++;

export default function App() {
  const { toggle: toggleTheme } = useTheme();
  const { toast, show: showToast } = useToast();

  const [config, setConfig] = useState(null);       // last /api/config payload
  const [status, setStatus] = useState("checking"); // checking | ok | setup | down
  const [messages, setMessages] = useState([]);
  const [threadId, setThreadId] = useState(null);   // LangGraph thread for this trip
  const [busy, setBusy] = useState(false);

  const conversationRef = useRef(null);
  const composerRef = useRef(null);

  const ready = !!(config && config.ready);

  /* ---------------- credentials ---------------- */

  const applyConfig = useCallback((data) => {
    setConfig(data);
    setStatus(data && data.ready ? "ok" : "setup");
  }, []);

  const refreshConfig = useCallback(async () => {
    try {
      const data = await api.getConfig();
      applyConfig(data);
      return data;
    } catch {
      setConfig(null);
      setStatus("down");
      return null;
    }
  }, [applyConfig]);

  useEffect(() => {
    refreshConfig();
    const id = setInterval(refreshConfig, ready ? 60000 : 5000);
    return () => clearInterval(id);
  }, [refreshConfig, ready]);

  /* ---------------- planning ---------------- */

  /* `summary` is set when the request came from the trip form: the bubble
     then shows short chips instead of the full generated prompt. */
  const send = useCallback(
    async (text, summary = null) => {
      if (busy) return false;
      const message = String(text || "").trim();
      if (!message) return false;

      if (!ready) {
        showToast("No live API — add your keys first.");
        return false;
      }

      const pendingId = uid();
      setBusy(true);
      setMessages((m) => [...m, { id: uid(), type: "user", text: message, summary }, { id: pendingId, type: "pending" }]);

      const replacePending = (item) =>
        setMessages((m) => m.map((x) => (x.id === pendingId ? { ...item, id: pendingId } : x)));

      try {
        const data = await api.planTrip(message, threadId);
        if (data.thread_id) setThreadId(data.thread_id);
        replacePending({ type: "result", result: { ...data, query: message } });
      } catch (err) {
        replacePending({ type: "error", kind: err.kind || "server", message: err.message || String(err) });
        refreshConfig();
      } finally {
        setBusy(false);
        requestAnimationFrame(() => composerRef.current?.focus());
      }
      return true;
    },
    [busy, ready, threadId, showToast, refreshConfig]
  );

  const startNewTrip = useCallback(() => {
    if (busy) return showToast("Wait for the current plan to finish.");
    setThreadId(null);
    setMessages([]);
    if (ready) composerRef.current?.focus();
  }, [busy, ready, showToast]);

  /* keep the newest message in view */
  useLayoutEffect(() => {
    const el = conversationRef.current;
    if (el && messages.length) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const hasMessages = messages.length > 0;

  return (
    <>
      {/* ambient background */}
      <div className="aurora" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
        <span className="grid" />
      </div>

      <div className="layout">
        <main className="main">
          <Topbar onNewTrip={startNewTrip} onToggleTheme={toggleTheme} />

          <div className="conversation" ref={conversationRef}>
            {!ready && !hasMessages && status === "setup" && (
              <section className="gate">
                <h2>Server isn&rsquo;t configured yet</h2>
                <p className="gate-sub">
                  The backend is missing{" "}
                  <code>{(config?.missing || []).join(", ") || "some keys"}</code>. Add{" "}
                  {(config?.missing || []).length === 1 ? "it" : "them"} to <code>backend/.env</code> and
                  restart the backend — this page will pick it up automatically.
                </p>
              </section>
            )}

            {!ready && !hasMessages && status === "down" && (
              <section className="gate">
                <h2>Can&rsquo;t reach the server</h2>
                <p className="gate-sub">
                  Start the FastAPI backend from the <code>backend/</code> folder with{" "}
                  <code>uv run python app.py</code> — this page reconnects automatically.
                </p>
              </section>
            )}

            {ready && !hasMessages && <TripForm onSubmit={send} busy={busy} disabled={!ready} />}

            <Messages items={messages} onToast={showToast} />
          </div>

          <Composer
            ref={composerRef}
            ready={ready}
            busy={busy}
            onSend={send}
            placeholder={
              hasMessages
                ? "Ask a follow-up — e.g. make day 3 more relaxed, or find cheaper hotels…"
                : "Prefer typing? Describe your trip in your own words…"
            }
          />
        </main>
      </div>

      <Toast toast={toast} />
    </>
  );
}
