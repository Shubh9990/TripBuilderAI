import { TRANSPORT_MODES } from "../lib/tripPrompt";
import { Icon, PATHS } from "./Icon";

export const MODE_ICONS = {
  flight: PATHS.plane,
  train: "M8 3h8a4 4 0 0 1 4 4v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a4 4 0 0 1 4-4ZM4 11h16M12 3v8M8 15h.01M16 15h.01M8 18l-2 3M16 18l2 3",
  car: "M5 11l1.6-4.6A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.4L19 11M3 16v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM7 17v2M17 17v2M7 14h.01M17 14h.01",
  bus: "M6 3h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 7h16M4 12h16M8 15h.01M16 15h.01M7 18v3M17 18v3",
  best: "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3ZM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z",
};

const GLOBE = "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20";
const HOME = "M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6";

/* Shown under From / To once both are filled.
   International -> fixed to flight. Domestic / unknown -> pick a mode. */
export function TransportPicker({ scope, fromCountry, toCountry, value, onChange }) {
  if (scope === "international") {
    return (
      <div className="tp-banner international">
        <span className="tp-banner-icon"><Icon d={GLOBE} /></span>
        <div>
          <strong>International trip</strong>
          <span>
            {fromCountry} → {toCountry} · you'll travel <b>by flight</b>. Pick your flight class under Travel style.
          </span>
        </div>
        <span className="tp-fixed"><Icon d={MODE_ICONS.flight} /> Flight</span>
      </div>
    );
  }

  return (
    <div className="tp">
      <div className="tp-head">
        <span className={"tp-tag " + scope}>
          <Icon d={scope === "domestic" ? HOME : MODE_ICONS.best} />
          {scope === "domestic" ? `Domestic trip · ${fromCountry}` : "How will you get there?"}
        </span>
        {scope === "domestic" ? (
          <span className="tp-sub">How would you like to travel?</span>
        ) : (
          <span className="tp-sub">We don't know one of these places, so choose a mode yourself.</span>
        )}
      </div>

      <div className="tp-modes" role="radiogroup" aria-label="Transport mode">
        {TRANSPORT_MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={value === m.value}
            className={"tp-mode" + (value === m.value ? " on" : "")}
            onClick={() => onChange(m.value)}
          >
            <span className="tp-mode-icon"><Icon d={MODE_ICONS[m.value]} /></span>
            <strong>{m.label}</strong>
            <small>{m.hint}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
