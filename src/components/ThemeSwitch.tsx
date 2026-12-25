import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { currentTheme } from "../lib/theme";
import type { Theme } from "../lib/theme";
import { toggleTheme } from "../lib/themeSheet";

export default function ThemeSwitch({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(currentTheme());
    const sync = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener("enzo:theme", sync);
    return () => window.removeEventListener("enzo:theme", sync);
  }, []);

  return (
    <button
      type="button"
      className={`theme-switch ${className}`}
      aria-label={theme === "dark" ? t.nav.toLight : t.nav.toDark}
      title={theme === "dark" ? t.nav.toLight : t.nav.toDark}
      onClick={toggleTheme}
    >
      <span className="core" aria-hidden="true" />
    </button>
  );
}
