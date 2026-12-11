"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { jeTrenutna, type Poveznica } from "@/lib/navigacija";
import Crte from "./Crte";

type Izbornik = (typeof import("./MobileMenu"))["default"];

/**
 * Zalijepljeno zaglavlje: grb s imenom (poveznica na početnu) i navigacija.
 * Na vrhu početne prozirno je i leži na heroju, nakon skrola postaje svijetla
 * traka. Ispod 1024 px ostaje grb s imenom i gumb mobilnog izbornika.
 * Trenutna stranica ima `aria-current="page"`; na početnoj
 * sidro sekcije koja je na sredini ekrana dobije `aria-current="location"`.
 */
export default function Header({ poveznice }: { poveznice: Poveznica[] }) {
  const [skrolano, setSkrolano] = useState(false);
  const [sekcija, setSekcija] = useState<string | null>(null);
  const putanja = usePathname();
  const naPocetnoj = putanja === "/";
  const [izbornik, setIzbornik] = useState<{ Drawer: Izbornik; otvoren: boolean } | null>(null);
  const kliknuto = useRef(false);

  // Drawer (UI SDK) stiže poslije hidratacije, ne u bundleu prije prvog crtanja.
  // Do tada isti gumb; klik u tom trenutku otvori izbornik čim stigne.
  useEffect(() => {
    import("./MobileMenu").then(({ default: Drawer }) =>
      setIzbornik({ Drawer, otvoren: kliknuto.current }),
    );
  }, []);

  useEffect(() => {
    const provjeri = () => setSkrolano(window.scrollY > 8);

    provjeri();
    window.addEventListener("scroll", provjeri, { passive: true });

    return () => window.removeEventListener("scroll", provjeri);
  }, []);

  useEffect(() => {
    if (!naPocetnoj) return;

    const promatrac = new IntersectionObserver(
      (unosi) => {
        for (const u of unosi) {
          const href = `/#${u.target.id}`;
          // sekcija koja izađe iz pojasa gasi oznaku, pa vrh stranice ne drži zadnju sekciju
          if (u.isIntersecting) setSekcija(href);
          else setSekcija((s) => (s === href ? null : s));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );

    document.querySelectorAll("main section[id]").forEach((s) => promatrac.observe(s));

    return () => {
      promatrac.disconnect();
      setSekcija(null);
    };
  }, [naPocetnoj]);

  const klase = ["zaglavlje", skrolano && "je-skrolano"]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={klase} id="vrh">
      <Link
        className="zaglavlje__grb"
        href="/"
        prefetch={false}
        aria-label="NK Vrapče, početna"
        aria-current={naPocetnoj ? "page" : undefined}
      >
        <Image src="/grb-128.webp" alt="" width={128} height={130} sizes="44px" />
        <span className="zaglavlje__ime">
          NK Vrapče<small>od 1938.</small>
        </span>
      </Link>
      <nav className="zaglavlje__nav" aria-label="Glavna navigacija">
        <ul>
          {poveznice.map((p) => {
            const trenutna = jeTrenutna(p.href, putanja);
            const uVidu = naPocetnoj && sekcija === p.href;
            const aktivno = trenutna || uVidu;

            return (
              <li key={p.href}>
                {p.vrsta === "vanjska" ? (
                  <a href={p.href} target="_blank" rel="noopener" className="zaglavlje__vanjska">
                    <span className="rola"><span data-t={p.label}>{p.label}</span></span>
                    <span aria-hidden> ↗</span>
                    <span className="sr-only"> (otvara se u novoj kartici)</span>
                  </a>
                ) : (
                  <Link
                    href={p.href}
                    prefetch={false}
                    className={aktivno ? "je-aktivno" : undefined}
                    aria-current={trenutna ? "page" : uVidu ? "location" : undefined}
                  >
                    <span className="rola"><span data-t={p.kratko ?? p.label}>{p.kratko ?? p.label}</span></span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      {izbornik ? (
        <izbornik.Drawer poveznice={poveznice} otvoren={izbornik.otvoren} />
      ) : (
        <button
          type="button"
          className="zaglavlje__izbornik"
          aria-label="Otvori izbornik"
          onClick={() => {
            kliknuto.current = true;
          }}
        >
          <Crte />
        </button>
      )}
    </header>
  );
}
