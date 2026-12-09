"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { jeTrenutna, type Poveznica } from "@/lib/navigacija";

/**
 * Zalijepljeno zaglavlje: grb s imenom (poveznica na početnu) i, od 1024 px,
 * iste destinacije kao donja traka i "Više". Na vrhu početne prozirno je i
 * leži na heroju, nakon skrola postaje svijetla traka. Ispod 1024 px ostaje
 * samo grb s imenom, jer navigaciju nosi donja traka.
 * Nakon prvih 600 px skrije se dok se skrola prema dolje i vrati čim se
 * krene gore (osim uz smanjen pokret); skrol prati ScrollTrigger, ne vlastiti
 * `scroll` listener. Trenutna stranica ima `aria-current="page"`; na početnoj
 * sidro sekcije koja je na sredini ekrana dobije `aria-current="location"`.
 */
export default function Header({ poveznice }: { poveznice: Poveznica[] }) {
  const [skrolano, setSkrolano] = useState(false);
  const [skriveno, setSkriveno] = useState(false);
  const [sekcija, setSekcija] = useState<string | null>(null);
  const putanja = usePathname();
  const naPocetnoj = putanja === "/";

  useEffect(() => {
    let gotovo = false;
    let skrol: { kill: () => void } | undefined;

    // GSAP se učita poslije hidratacije, da ne čeka prvo crtanje svake stranice.
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (gotovo) return;
        gsap.registerPlugin(ScrollTrigger);

        const tiho = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        skrol = ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (st) => {
            const y = st.scroll();

            setSkrolano(y > 8);

            if (!tiho && y > 600 && st.direction === 1) setSkriveno(true);

            if (st.direction === -1) setSkriveno(false);
          },
          // Stranica otvorena usred skrola (povratak, sidro): rub zaglavlja odmah.
          onRefresh: (st) => setSkrolano(st.scroll() > 8),
        });
      },
    );

    return () => {
      gotovo = true;
      skrol?.kill();
    };
  }, []);

  useEffect(() => {
    if (!naPocetnoj) return;

    const promatrac = new IntersectionObserver(
      (unosi) => {
        for (const u of unosi) if (u.isIntersecting) setSekcija(`/#${u.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );

    document.querySelectorAll("main section[id]").forEach((s) => promatrac.observe(s));

    return () => {
      promatrac.disconnect();
      setSekcija(null);
    };
  }, [naPocetnoj]);

  const klase = ["zaglavlje", skrolano && "je-skrolano", skriveno && "je-skriveno"]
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
                {p.vanjska ? (
                  <a href={p.href} target="_blank" rel="noopener" className="zaglavlje__vanjska">
                    {p.label}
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
                    {p.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
