import { useState } from "react";
import type { ReactNode } from "react";

/* Les longues fiches restent floues : on copie sans lire, ou on touche pour lire. */
export default function Veil({ label, children }: { label: string; children: ReactNode }) {
  const [shut, setShut] = useState(true);
  return (
    <div className="veil" data-shut={shut || undefined}>
      <div inert={shut}>{children}</div>
      <button type="button" aria-expanded={!shut} onClick={() => setShut(!shut)}>
        <span>{shut ? label : "Cacher"}</span>
      </button>
    </div>
  );
}
