"use client";

import { CalendarDays, Ellipsis, House, ListOrdered, Shirt, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { aktivnoOdrediste, type Navigacija, type Odrediste } from "@/lib/navigacija";

type Sheet = (typeof import("./Vise"))["default"];

const IKONE: Record<Odrediste, LucideIcon> = {
  pocetna: House,
  utakmice: CalendarDays,
  tablica: ListOrdered,
  momcad: Shirt,
  vise: Ellipsis,
};

export function Stavka({ ikona: Ikona, label }: { ikona: LucideIcon; label: string }) {
  return (
    <>
      <Ikona className="dtraka__ikona" aria-hidden strokeWidth={1.75} />
      <span className="dtraka__label">{label}</span>
    </>
  );
}

/**
 * Donja traka ispod 1024 px, kao u aplikaciji: Početna, Utakmice, Tablica,
 * Momčad i Više. Aktivna destinacija je zlatna s crtom na vrhu i nosi
 * `aria-current="page"`; "Više" je aktivan na stranicama iz sheeta (Novosti).
 * Sheet (Radix Dialog iz `ui` paketa) stiže poslije hidratacije, ne u bundleu
 * prije prvog crtanja; do tada isti gumb, a klik u tom trenutku otvori sheet
 * čim stigne.
 */
export default function DonjaTraka({ nav }: { nav: Navigacija }) {
  const putanja = usePathname();
  const aktivno = aktivnoOdrediste(putanja);
  const [sheet, setSheet] = useState<{ Vise: Sheet; otvoren: boolean } | null>(null);
  const kliknuto = useRef(false);

  useEffect(() => {
    import("./Vise").then(({ default: Vise }) => setSheet({ Vise, otvoren: kliknuto.current }));
  }, []);

  return (
    <nav className="dtraka" aria-label="Navigacija">
      <ul className="dtraka__popis">
        {nav.traka.map((p) => (
          <li key={p.odrediste}>
            <Link
              href={p.href}
              prefetch={false}
              className="dtraka__stavka"
              aria-current={aktivno === p.odrediste ? "page" : undefined}
            >
              <Stavka ikona={IKONE[p.odrediste]} label={p.label} />
            </Link>
          </li>
        ))}
        <li>
          {sheet ? (
            <sheet.Vise
              poveznice={nav.vise}
              putanja={putanja}
              aktivno={aktivno === "vise"}
              otvoren={sheet.otvoren}
              ikona={<Stavka ikona={IKONE.vise} label="Više" />}
            />
          ) : (
            <button
              type="button"
              className="dtraka__stavka"
              aria-haspopup="dialog"
              aria-expanded={false}
              data-aktivno={aktivno === "vise" ? "" : undefined}
              onClick={() => {
                kliknuto.current = true;
              }}
            >
              <Stavka ikona={IKONE.vise} label="Više" />
            </button>
          )}
        </li>
      </ul>
    </nav>
  );
}
