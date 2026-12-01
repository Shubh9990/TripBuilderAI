export function Toast({ toast }) {
  return (
    <div
      className={"toast" + (toast.visible ? " show" : "")}
      role="status"
      aria-live="polite"
      hidden={!toast.mounted}
    >
      {toast.message}
    </div>
  );
}
