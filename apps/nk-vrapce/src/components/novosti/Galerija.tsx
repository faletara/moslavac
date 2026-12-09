"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";

const ucitajSvjetlo = () => import("./Svjetlo");

const Svjetlo = dynamic(ucitajSvjetlo, { ssr: false });

/**
 * Galerija članka: mreža kvadratnih sličica, a klik otvara fotografiju
 * cijelu u svjetlu (UI SDK Dialog) s prethodnom i sljedećom, i strelicama na
 * tipkovnici. Svjetlo se učita tek kad navijač krene prema sličici, pa ne
 * opterećuje prvo učitavanje članka.
 */
export default function Galerija({ slike, naslov }: { slike: string[]; naslov: string }) {
  const [indeks, setIndeks] = useState(0);
  const [otvoreno, setOtvoreno] = useState(false);
  const [pokrenuto, setPokrenuto] = useState(false);
  const slicica = useRef<HTMLButtonElement | null>(null);
  const ukupno = slike.length;

  const pomak = useCallback(
    (koliko: number) => setIndeks((i) => (i + koliko + ukupno) % ukupno),
    [ukupno],
  );

  return (
    <>
      <ul className="galerija">
        {slike.map((src, i) => (
          <li key={src} className="galerija__stavka">
            <button
              type="button"
              className="galerija__gumb"
              aria-label={`Otvori fotografiju ${i + 1} od ${ukupno}`}
              onPointerEnter={ucitajSvjetlo}
              onFocus={ucitajSvjetlo}
              onClick={(e) => {
                slicica.current = e.currentTarget;
                setIndeks(i);
                setOtvoreno(true);
                setPokrenuto(true);
              }}
            >
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" />
            </button>
          </li>
        ))}
      </ul>

      {pokrenuto && (
        <Svjetlo
          slike={slike}
          naslov={naslov}
          indeks={indeks}
          otvoreno={otvoreno}
          zatvori={() => setOtvoreno(false)}
          pomak={pomak}
          slicica={() => slicica.current}
        />
      )}
    </>
  );
}
