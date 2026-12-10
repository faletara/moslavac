"use client";

import { startTransition, useId, useState, type ReactNode } from "react";
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@/components/sdk/segmented-control";

export interface Prekidac {
  /** Ime podatkovnog atributa na omotu (`data-<ime>`). */
  ime: string;
  oznaka: string;
  zadano: string;
  opcije: { v: string; n: string }[];
}

/**
 * UI SDK prekidači (Segmented Control) iznad kadra. Izbor se ne crta u
 * Reactu nego postaje `data-*` atribut omota, pa server iscrta kartice jednom,
 * a CSS ih filtrira, poreda (`order`) ili prebaci u popis. Filtar grupe
 * (`ime: "grupa"`) sakrije ostale grupe.
 */
export default function Prekidaci({
  prekidaci,
  className,
  trakaClassName,
  children,
}: {
  prekidaci: Prekidac[];
  className: string;
  trakaClassName: string;
  children: ReactNode;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [stanje, setStanje] = useState<Record<string, string>>(() =>
    Object.fromEntries(prekidaci.map((p) => [p.ime, p.zadano])),
  );
  const atributi = Object.fromEntries(Object.entries(stanje).map(([k, v]) => [`data-${k}`, v]));
  const grupa = stanje.grupa;

  return (
    <div id={`p${id}`} className={className} {...atributi}>
      {grupa && grupa !== "sve" && (
        <style>{`#p${id} [data-grupa]:not([data-grupa="${grupa}"]){display:none}`}</style>
      )}
      <div className={trakaClassName}>
        {prekidaci.map((p) => (
          <SegmentedControl
            key={p.ime}
            aria-label={p.oznaka}
            // upravljano: `DioSdk` pri dolasku modula zamijeni lijeni dio pravim, a zadana vrijednost bi se tada vratila
            value={stanje[p.ime]}
            className="prekidac"
            onValueChange={(v: string | null) => {
              if (v) startTransition(() => setStanje((s) => ({ ...s, [p.ime]: v })));
            }}
          >
            <SegmentedControlIndicator className="prekidac__pokazivac" />
            {p.opcije.map((o) => (
              <SegmentedControlItem key={o.v} value={o.v} className="prekidac__opcija">
                {o.n}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        ))}
      </div>
      {children}
    </div>
  );
}
