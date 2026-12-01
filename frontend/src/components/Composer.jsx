import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Icon, PATHS } from "./Icon";

export const Composer = forwardRef(function Composer({ ready, busy, onSend, placeholder }, ref) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }));

  // auto-grow the textarea up to 200px
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [text]);

  const submit = (e) => {
    e?.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    if (onSend(message) !== false) setText("");
  };

  const disabled = !ready || busy;

  return (
    <div className={"composer-wrap" + (ready ? "" : " is-locked")}>
      <form className="composer" autoComplete="off" onSubmit={submit}>
        <textarea
          ref={inputRef}
          rows={1}
          placeholder={placeholder}
          aria-label="Describe your trip"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) submit(e);
          }}
        />

        <button
          type="submit"
          className={"btn btn-primary send-btn" + (busy ? " is-busy" : "")}
          aria-label="Plan trip"
          disabled={disabled}
        >
          <Icon d={PATHS.send} className="ico-send" />
          <span className="spinner" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
});
