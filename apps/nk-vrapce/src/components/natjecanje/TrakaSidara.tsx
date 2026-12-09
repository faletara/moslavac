"use client";

import { useEffect, useRef, useState } from "react";

/** Sidro trake: id sekcije na stranici i natpis. */
export interface Sidro {
  id: string;
  naziv: string;
}

/**
 * Sticky traka sidara u jeziku tabova match centra. Sidra su obične
 * poveznice (skok bez glatkog skrolanja); aktivno je ono čija je sekcija
 * zadnja prešla gornji rub ispod trake.
 */
export default function TrakaSidara({
  sidra,
  oznaka = "Dijelovi stranice",
  className = "",
}: {
  sidra: Sidro[];
  oznaka?: string;
  className?: string;
}) {
  const [aktivno, setAktivno] = useState<string>(sidra[0]?.id ?? "");
  const traka = useRef<HTMLElement>(null);

  useEffect(() => {
    const sekcije = sidra.flatMap((s) => {
      const el = document.getElementById(s.id);

      return el ? [el] : [];
    });

    if (sekcije.length === 0) return;

    let okvir = 0;
    const odredi = () => {
      okvir = 0;
      const rub = (traka.current?.getBoundingClientRect().bottom ?? 0) + 24;
      const naDnu = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const presle = sekcije.filter((el) => el.getBoundingClientRect().top <= rub);
      const id = naDnu ? sekcije.at(-1)!.id : (presle.at(-1) ?? sekcije[0]).id;

      setAktivno(id);
    };
    const naSkrol = () => {
      if (!okvir) okvir = requestAnimationFrame(odredi);
    };

    odredi();
    window.addEventListener("scroll", naSkrol, { passive: true });
    window.addEventListener("resize", naSkrol);

    return () => {
      cancelAnimationFrame(okvir);
      window.removeEventListener("scroll", naSkrol);
      window.removeEventListener("resize", naSkrol);
    };
  }, [sidra]);

  return (
    <nav className={`natj-traka ${className}`} aria-label={oznaka} ref={traka}>
      <ul className="omot natj-traka__popis">
        {sidra.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className="natj-traka__sidro"
              aria-current={aktivno === s.id ? "location" : undefined}
              onClick={() => setAktivno(s.id)}
            >
              {s.naziv}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
