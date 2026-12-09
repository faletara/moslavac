"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface TabKategorije {
  kljuc: string;
  naziv: string;
  href: string;
}

/**
 * Sticky birač kategorija u stilu tabova match centra: noćnoplava traka,
 * verzal, zlatna crta ispod aktivne. Svaka kategorija ima svoj URL, pa su to
 * poveznice s `aria-current`, a ne ARIA tabovi. Kad traka ne stane, rub koji
 * skriva kategorije blijedi, a desno stoji strelica kao naznaka da se traka
 * kliže. Aktivna se pri učitavanju dovede u vidno polje (samo vodoravno).
 */
export default function TaboviKategorija({ stavke, aktivna }: { stavke: TabKategorije[]; aktivna: string }) {
  const niz = useRef<HTMLUListElement>(null);
  const [rubovi, setRubovi] = useState({ lijevo: false, desno: false });

  useEffect(() => {
    const ul = niz.current;

    if (!ul) return;

    const tab = ul.querySelector<HTMLElement>('[aria-current="page"]');

    if (tab) ul.scrollLeft = Math.max(0, tab.offsetLeft - (ul.clientWidth - tab.offsetWidth) / 2);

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
          {stavke.map((s) => (
            <li key={s.kljuc}>
              <Link
                href={s.href}
                className="chip"
                aria-current={s.kljuc === aktivna ? "page" : undefined}
                prefetch={false}
              >
                {s.naziv}
              </Link>
            </li>
          ))}
        </ul>
        <span className="chipovi__naznaka" aria-hidden />
      </div>
    </nav>
  );
}
