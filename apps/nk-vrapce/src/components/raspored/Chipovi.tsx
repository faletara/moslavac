"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { putanjaRasporeda, type Kategorija } from "@/lib/raspored";

/**
 * Sticky traka kategorija: poveznice na stranice kategorija, ne tabovi, jer
 * svaka kategorija ima svoj URL. Na mobitelu traka klizi vodoravno, pa se
 * aktivni chip pri učitavanju dovede u vidno polje (samo vodoravno, bez
 * pomicanja stranice).
 */
export default function Chipovi({ kategorije, aktivna }: { kategorije: Kategorija[]; aktivna: string | null }) {
  const niz = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = niz.current;
    const chip = ul?.querySelector<HTMLElement>('[aria-current="page"]');

    if (!ul || !chip) return;

    const lijevo = chip.offsetLeft - (ul.clientWidth - chip.offsetWidth) / 2;

    ul.scrollLeft = Math.max(0, lijevo);
  }, [aktivna]);

  return (
    <nav className="chipovi" aria-label="Kategorije">
      <div className="omot">
        <ul className="chipovi__niz" ref={niz}>
          {[null, ...kategorije].map((k) => {
            const slug = k?.slug ?? null;

            return (
              <li key={slug ?? "sve"}>
                <Link
                  href={putanjaRasporeda(k)}
                  className="chip"
                  aria-current={slug === aktivna ? "page" : undefined}
                  prefetch={false}
                >
                  {k ? k.naziv : "Sve"}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
