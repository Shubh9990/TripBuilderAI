import { useCallback, useRef, useState } from "react";

/* Two-step state so the CSS fade (.toast.show) has something to animate. */
export function useToast() {
  const [toast, setToast] = useState({ message: "", visible: false, mounted: false });
  const timers = useRef([]);

  const show = useCallback((message) => {
    timers.current.forEach(clearTimeout);
    setToast({ message, visible: false, mounted: true });
    requestAnimationFrame(() => setToast((t) => ({ ...t, visible: true })));
    timers.current = [
      setTimeout(() => {
        setToast((t) => ({ ...t, visible: false }));
        timers.current.push(
          setTimeout(() => setToast((t) => ({ ...t, mounted: false })), 250)
        );
      }, 2800),
    ];
  }, []);

  return { toast, show };
}
