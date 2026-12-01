import { useCallback, useEffect, useState } from "react";

const THEME_KEY = "tripbuilderai.theme";

export function useTheme() {
  // index.html already set data-theme before React loaded; start from that.
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute("data-theme") || "dark"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage can be unavailable (private mode) - theme still works */
    }
  }, [theme]);

  const toggle = useCallback(
    () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    []
  );

  return { theme, toggle };
}
