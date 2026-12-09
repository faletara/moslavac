"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Sekcija } from "@/lib/home";
import MobileMenu from "./MobileMenu";
import { glavnaNavigacija, hrefSidra } from "./nav";

/**
 * Zalijepljeno zaglavlje: grb s imenom i navigacija po sekcijama. Na vrhu
 * početne prozirno je i leži na heroju, nakon skrola postaje svijetla traka. Ispod 1181 px ostaje grb i izbornik.
 * Nakon prvih 600 px skrije se dok se skrola prema dolje i vrati čim se
 * krene gore (osim uz smanjen pokret); skrol prati ScrollTrigger, ne vlastiti
 * `scroll` listener. Poveznica sekcije koja je na sredini
 * ekrana dobije tanku crtu.
 */
export default function Header({ sekcije }: { sekcije: Sekcija[] }) {
  const [skrolano, setSkrolano] = useState(false);
  const [skriveno, setSkriveno] = useState(false);
  const [aktivno, setAktivno] = useState<string | null>(null);
  const naPocetnoj = usePathname() === "/";

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const tiho = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const skrol = ScrollTrigger.create({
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

    return () => skrol.kill();
  }, []);

  useEffect(() => {
    const promatrac = new IntersectionObserver(
      (unosi) => {
        for (const u of unosi) if (u.isIntersecting) setAktivno(`#${u.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );

    document.querySelectorAll("main section[id]").forEach((s) => promatrac.observe(s));

    return () => promatrac.disconnect();
  }, []);

  const klase = ["zaglavlje", skrolano && "je-skrolano", skriveno && "je-skriveno"]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={klase} id="vrh">
      <a className="zaglavlje__grb" href="#vrh" aria-label="NK Vrapče, na vrh stranice">
        <Image src="/grb-128.webp" alt="" width={128} height={130} sizes="44px" />
        <span className="zaglavlje__ime">
          NK Vrapče<small>od 1938.</small>
        </span>
      </a>
      <nav className="zaglavlje__nav" aria-label="Glavna navigacija">
        <ul>
          {glavnaNavigacija(sekcije).map((link) => (
            <li key={link.href}>
              <a
                href={hrefSidra(link.href, naPocetnoj)}
                className={aktivno === link.href ? "je-aktivno" : undefined}
                aria-current={aktivno === link.href ? "location" : undefined}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <MobileMenu sekcije={sekcije} />
    </header>
  );
}
