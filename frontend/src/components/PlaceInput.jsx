import { useEffect, useId, useMemo, useRef, useState } from "react";
import { PLACES } from "../lib/tripPrompt";
import { Icon } from "./Icon";

const ICONS = {
  from: "M2 22h20M6.4 17.2 4 12l2.2-.7 2.6 2 3.6-1.4-4.7-5.6 2.4-.8 6.8 4.3 4-1.5a1.8 1.8 0 0 1 1.3 3.4L6.4 17.2Z", // take-off
  to: "M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Zm0-9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", // pin
};

/* Bold the part of the name that matches what was typed. */
function Highlight({ text, query }) {
  const q = query.trim().toLowerCase();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/* Searchable place picker. Suggests popular places (grouped by region) but
   accepts any text, so smaller towns still work. */
export function PlaceInput({ label, value, onChange, error, placeholder, kind = "to", exclude }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const id = useId();

  const results = useMemo(() => {
    const q = value.trim().toLowerCase();
    const skip = (exclude || "").trim().toLowerCase();
    let list = PLACES.filter((p) => p.name.toLowerCase() !== skip);
    if (q) {
      list = list
        .filter((p) => p.name.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q))
        // name matches first (earliest match wins), country/state-only matches last
        .sort((a, b) => {
          const rank = (p) => {
            const i = p.name.toLowerCase().indexOf(q);
            return i < 0 ? 1000 : i;
          };
          return rank(a) - rank(b);
        });
      // an exact match needs no suggestions
      if (list.length === 1 && list[0].name.toLowerCase() === q) return [];
    }
    return list.slice(0, q ? 8 : 60);
  }, [value, exclude]);

  // group by region only when browsing (no query)
  const grouped = !value.trim();

  useEffect(() => setActive(0), [value]);

  // "goa" -> "Goa": snap to the known spelling once the user is done typing
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) {
      const q = value.trim().toLowerCase();
      const match = q && PLACES.find((p) => p.name.toLowerCase() === q);
      if (match && match.name !== value) onChange(match.name);
    }
    wasOpen.current = open;
  }, [open, value, onChange]);

  // close when clicking anywhere else
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // keep the highlighted option visible while using the arrow keys
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (place) => {
    onChange(place.name);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && results[active]) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    }
  };

  const showList = open && results.length > 0;
  let lastRegion = null;

  return (
    <div className={"field place-field" + (error ? " has-error" : "") + (showList ? " is-open" : "")} ref={wrapRef}>
      <span id={id + "-label"}>{label}</span>

      <div className="place-control">
        <span className="place-icon"><Icon d={ICONS[kind]} /></span>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-labelledby={id + "-label"}
          aria-expanded={showList}
          aria-controls={id + "-list"}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        />
        {value ? (
          <button
            type="button"
            className="place-clear"
            tabIndex={-1}
            aria-label={`Clear ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { onChange(""); setOpen(true); inputRef.current?.focus(); }}
          >
            <Icon d="M18 6 6 18M6 6l12 12" />
          </button>
        ) : (
          <span className="place-caret" aria-hidden="true"><Icon d="m6 9 6 6 6-6" /></span>
        )}
        {showList && (
          <ul className="place-list" role="listbox" id={id + "-list"} ref={listRef}>
            {results.map((p, i) => {
              const header = grouped && p.region !== lastRegion ? p.region : null;
              lastRegion = p.region;
              return [
                header && <li key={"h-" + header} className="place-group" role="presentation">{header}</li>,
                <li
                  key={p.name}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  className={"place-option" + (i === active ? " active" : "")}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                >
                  <span className="place-opt-icon"><Icon d={ICONS.to} /></span>
                  <span className="place-opt-text">
                    <strong><Highlight text={p.name} query={value} /></strong>
                    <small>{p.sub}</small>
                  </span>
                </li>,
              ];
            })}
          </ul>
        )}
      </div>

      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
