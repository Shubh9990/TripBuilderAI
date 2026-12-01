import { useState } from "react";
import {
  BUDGETS, CURRENCIES, DIETS, DURATIONS, EMPTY_TRIP, INTERESTS,
  MODE_OPTIONS, PACES, STAYS, TRAVEL_TYPES,
  buildTripPrompt, effectiveMode, placeCountry, summarizeTrip, tripScope, validateTrip,
} from "../lib/tripPrompt";
import { Icon, PATHS } from "./Icon";
import { PlaceInput } from "./PlaceInput";
import { MODE_ICONS, TransportPicker } from "./TransportPicker";

/* Quick-start examples fill the form instead of sending straight away,
   so people can tweak them first. */
const EXAMPLES = [
  { emoji: "🏝️", title: "Bali honeymoon", sub: "Mumbai · 6 days · couple",
    trip: { from: "Mumbai", to: "Bali", days: "6", travelType: "couple", people: "2", budget: "mid-range", pace: "relaxed", stay: "resort", interests: ["beaches", "relaxation & wellness", "food"] } },
  { emoji: "🇯🇵", title: "Japan food & temples", sub: "Delhi · 8 days · solo",
    trip: { from: "Delhi", to: "Tokyo", days: "8", travelType: "solo", people: "1", budget: "mid-range", pace: "balanced", interests: ["food", "temples & spirituality", "history & culture"] } },
  { emoji: "🏔️", title: "Manali with friends", sub: "Delhi · 5 days · budget",
    trip: { from: "Delhi", to: "Manali", days: "5", travelType: "friends", people: "4", budget: "budget", pace: "packed", stay: "homestay", transport: "bus", interests: ["adventure", "nature", "photography"] } },
  { emoji: "🏙️", title: "Dubai family trip", sub: "Bengaluru · 5 days · family",
    trip: { from: "Bengaluru", to: "Dubai", days: "5", travelType: "family", people: "2", children: "2", budget: "luxury", pace: "balanced", stay: "hotel", interests: ["kid-friendly activities", "shopping", "beaches"] } },
];

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const today = () => new Date().toISOString().slice(0, 10);

function Select({ label, value, onChange, options, disabled }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o} value={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value}>{o.label}</option>
          )
        )}
      </select>
    </label>
  );
}

function Text({ label, value, onChange, error, ...rest }) {
  return (
    <label className={"field" + (error ? " has-error" : "")}>
      <span>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" {...rest} />
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function TripForm({ onSubmit, busy, disabled }) {
  const [trip, setTrip] = useState(EMPTY_TRIP);
  const [errors, setErrors] = useState({});

  const set = (key) => (value) => {
    setTrip((t) => {
      const next = { ...t, [key]: value };
      // keep the traveller count consistent with the trip type
      if (key === "travelType") {
        const type = TRAVEL_TYPES.find((x) => x.value === value);
        if (type && type.people) next.people = String(type.people);
        if (value !== "family") next.children = "0";
      }
      return next;
    });
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleInterest = (value) =>
    setTrip((t) => ({
      ...t,
      interests: t.interests.includes(value)
        ? t.interests.filter((v) => v !== value)
        : [...t.interests, value],
    }));

  const swap = () => setTrip((t) => ({ ...t, from: t.to, to: t.from }));

  const submit = (e) => {
    e.preventDefault();
    const found = validateTrip(trip);
    setErrors(found);
    if (Object.keys(found).length) {
      // bring the first problem into view (the action bar is sticky, so it may be far away)
      requestAnimationFrame(() => {
        const el = document.querySelector(".trip-form .has-error input");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      });
      return;
    }
    onSubmit(buildTripPrompt(trip), summarizeTrip(trip));
  };

  const fixedPeople = trip.travelType === "solo" || trip.travelType === "couple";
  const bothPlaces = trip.from.trim() && trip.to.trim();
  const scope = tripScope(trip.from, trip.to);
  const mode = effectiveMode(trip);
  const modeOption = MODE_OPTIONS[mode]; // null for "best"
  const currency = CURRENCIES.find((c) => c.value === trip.currency);

  const loadExample = (ex) => {
    setTrip({ ...EMPTY_TRIP, ...ex.trip });
    setErrors({});
  };

  // live one-line summary for the sticky action bar
  const travellers = Number(trip.people) + Number(trip.children || 0);
  const summary =
    trip.from.trim() && trip.to.trim()
      ? `${trip.from.trim()} → ${trip.to.trim()}`
      : trip.to.trim()
      ? `Trip to ${trip.to.trim()}`
      : "Fill in where you're going";

  return (
    <section className="hero trip-hero">
      <h2>
        Where to <span className="grad">next</span>?
      </h2>
      <p className="hero-sub">
        Answer a few quick questions — our agents research flights, hotels,
        weather and a day-by-day itinerary for you.
      </p>

      <div className="tf-quick">
        <span className="tf-quick-label">Try an example:</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.title} type="button" onClick={() => loadExample(ex)} title={ex.sub}>
            <span aria-hidden="true">{ex.emoji}</span>
            {ex.title}
          </button>
        ))}
      </div>

      <form className="trip-form" onSubmit={submit} noValidate>
        {/* 1 · where */}
        <div className="tf-section">
          <div className="tf-head">
            <span className="tf-num">1</span>
            <div><h3>Where</h3><p>Your starting city, destination and how you'll get there.</p></div>
          </div>
          <div className="tf-body">
            <div className="tf-row route">
              <PlaceInput kind="from" label="From" placeholder="Search a city, e.g. Mumbai" value={trip.from} onChange={set("from")} error={errors.from} exclude={trip.to} />
              <button type="button" className="icon-btn tf-swap" title="Swap" aria-label="Swap origin and destination" onClick={swap}>
                <Icon d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
              </button>
              <PlaceInput kind="to" label="To" placeholder="Where to? e.g. Bali" value={trip.to} onChange={set("to")} error={errors.to} exclude={trip.from} />
            </div>

            {bothPlaces && (
              <TransportPicker
                scope={scope}
                fromCountry={placeCountry(trip.from)}
                toCountry={placeCountry(trip.to)}
                value={trip.transport}
                onChange={set("transport")}
              />
            )}
          </div>
        </div>

        {/* 2 · when */}
        <div className="tf-section">
          <div className="tf-head">
            <span className="tf-num">2</span>
            <div><h3>When</h3><p>Skip the date if you haven't decided yet.</p></div>
          </div>
          <div className="tf-body">
            <div className="tf-row cols-3">
              <label className="field">
                <span>Departure <em>(optional)</em></span>
                <input type="date" min={today()} value={trip.date} onChange={(e) => set("date")(e.target.value)} />
              </label>
              <Select
                label="Trip length"
                value={trip.days}
                onChange={set("days")}
                options={DURATIONS.map((d) => ({ value: String(d), label: `${d} days` }))}
              />
              <label className={"tf-check" + (trip.flexible ? " on" : "")}>
                <input type="checkbox" checked={trip.flexible} onChange={(e) => set("flexible")(e.target.checked)} />
                <span>Flexible dates</span>
              </label>
            </div>
          </div>
        </div>

        {/* 3 · who */}
        <div className="tf-section">
          <div className="tf-head">
            <span className="tf-num">3</span>
            <div><h3>Who's going</h3><p>Helps us pick hotels and activities.</p></div>
          </div>
          <div className="tf-body">
            <div className="tf-row cols-3">
              <Select label="Travelling as" value={trip.travelType} onChange={set("travelType")} options={TRAVEL_TYPES} />
              <Select label="Adults" value={trip.people} onChange={set("people")} options={range(1, 12)} disabled={fixedPeople} />
              <Select
                label="Children"
                value={trip.children}
                onChange={set("children")}
                options={range(0, 6)}
                disabled={trip.travelType !== "family"}
              />
            </div>
          </div>
        </div>

        {/* 4 · budget */}
        <div className="tf-section">
          <div className="tf-head">
            <span className="tf-num">4</span>
            <div><h3>Budget</h3><p>Total for the whole group, flights included.</p></div>
          </div>
          <div className="tf-body">
            <div className="tf-row cols-3">
              <Select label="Budget level" value={trip.budget} onChange={set("budget")} options={BUDGETS} />
              <Text
                label="Amount (optional)"
                type="number"
                min="0"
                step="1000"
                inputMode="numeric"
                placeholder={trip.currency === "INR" ? "e.g. 150000" : "e.g. 2000"}
                value={trip.amount}
                onChange={set("amount")}
                error={errors.amount}
              />
              <Select
                label="Currency"
                value={trip.currency}
                onChange={set("currency")}
                options={CURRENCIES.map((c) => ({ value: c.value, label: `${c.symbol.trim()}  ${c.value}` }))}
              />
            </div>
          </div>
        </div>

        {/* 5 · style */}
        <div className="tf-section">
          <div className="tf-head">
            <span className="tf-num">5</span>
            <div><h3>Travel style</h3><p>Pace, stay and what you love doing.</p></div>
          </div>
          <div className="tf-body">
            <div className="tf-row cols-2">
              <Select label="Pace" value={trip.pace} onChange={set("pace")} options={PACES} />
              <Select label="Stay" value={trip.stay} onChange={set("stay")} options={STAYS} />
              {modeOption && (
                <Select
                  label={modeOption.label}
                  value={trip[modeOption.key]}
                  onChange={set(modeOption.key)}
                  options={modeOption.options}
                />
              )}
              <Select label="Food preference" value={trip.diet} onChange={set("diet")} options={DIETS} />
            </div>

            <div className="tf-interests">
              <span className="field-span">Interests <em>(pick any)</em></span>
              <div className="chips">
                {INTERESTS.map((i) => (
                  <button
                    key={i.value}
                    type="button"
                    className={"chip" + (trip.interests.includes(i.value) ? " on" : "")}
                    aria-pressed={trip.interests.includes(i.value)}
                    onClick={() => toggleInterest(i.value)}
                  >
                    {i.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Anything else? <em>(optional)</em></span>
              <textarea
                rows={2}
                placeholder="e.g. one day of scuba diving, avoid long drives, my mother uses a wheelchair…"
                value={trip.notes}
                onChange={(e) => set("notes")(e.target.value)}
              />
            </label>
          </div>
        </div>

        {/* sticky action bar */}
        <div className="tf-foot">
          <div className="tf-summary">
            <strong>{summary}</strong>
            {" · "}{trip.days} days · {travellers} traveller{travellers === 1 ? "" : "s"} · {BUDGETS.find((b) => b.value === trip.budget).label}
            {bothPlaces && <span className="tf-mode-pill"><Icon d={MODE_ICONS[mode]} />{mode === "best" ? "Best option" : mode[0].toUpperCase() + mode.slice(1)}</span>}
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => { setTrip(EMPTY_TRIP); setErrors({}); }}>
            Reset
          </button>
          <button type="submit" className={"btn btn-primary tf-submit" + (busy ? " is-busy" : "")} disabled={disabled || busy}>
            <span className="btn-label">Plan my trip</span>
            <Icon d={PATHS.send} />
            <span className="spinner" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  );
}
