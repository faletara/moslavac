"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { putanjaRasporeda, type Kategorija } from "@/lib/raspored";

/**
 * Sticky traka kategorija: poveznice na stranice kategorija, ne tabovi, jer
 * svaka kategorija ima svoj URL. Kad traka ne stane, rub koji skriva chipove
 * blijedi, a desno stoji strelica kao naznaka da se traka kliže. Aktivni chip
 * se pri učitavanju dovede u vidno polje (samo vodoravno, bez pomicanja
 * stranice).
 */
export default function Chipovi({ kategorije, aktivna }: { kategorije: Kategorija[]; aktivna: string | null }) {
  const niz = useRef<HTMLUListElement>(null);
  const [rubovi, setRubovi] = useState({ lijevo: false, desno: false });

  useEffect(() => {
    const ul = niz.current;

    if (!ul) return;

    const chip = ul.querySelector<HTMLElement>('[aria-current="page"]');

    if (chip) ul.scrollLeft = Math.max(0, chip.offsetLeft - (ul.clientWidth - chip.offsetWidth) / 2);

    const provjeri = () =>
      setRubovi({
        lijevo: ul.scrollLeft > 2,
        desno: ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 2,
      });
    const promatrac = new ResizeObserver(provjeri);

    provjeri();
    ul.addEventListener("scroll", provjeri, { passive: true });
    promatrac.observe(ul);

    return () => {
      ul.removeEventListener("scroll", provjeri);
      promatrac.disconnect();
    };
  }, [aktivna]);

  return (
    <nav
      className="chipovi"
      aria-label="Kategorije"
      data-lijevo={rubovi.lijevo ? "" : undefined}
      data-desno={rubovi.desno ? "" : undefined}
    >
      <div className="omot chipovi__omot">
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
        <span className="chipovi__naznaka" aria-hidden />
      </div>
    </nav>
  );
}
