import Image from "next/image";
import Link from "next/link";
import { KLUB } from "@/lib/club";
import type { Poveznica } from "@/lib/navigacija";

/**
 * Tamnoplavo podnožje, nastavak plakata "Dođi na utakmicu" (adresa je tamo, pa
 * je ovdje nema): grb s imenom, iste destinacije kao navigacija (Shop jednom, u kontaktima),
 * kontakti i traka s izvorom podataka.
 */
export default function Footer({ poveznice }: { poveznice: Poveznica[] }) {
  return (
    <footer className="podnozje">
      <div className="omot">
        <div className="podnozje__mreza">
          <div className="podnozje__klub">
            <Image src="/grb-336.webp" alt="" width={336} height={340} sizes="72px" />
            <p className="podnozje__ime">
              NK Vrapče
              <small>od 1938.</small>
            </p>
          </div>

          <nav className="podnozje__stupac" aria-labelledby="podnozje-stranica">
            <h2 className="podnozje__h" id="podnozje-stranica">
              Stranica
            </h2>
            <ul>
              {poveznice
                .filter((p) => p.vrsta !== "vanjska")
                .map((p) => (
                  <li key={p.href}>
                    <Link href={p.href} prefetch={false}>
                      {p.label}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>

          <div className="podnozje__stupac">
            <h2 className="podnozje__h">Kontakt</h2>
            <ul>
              <li><a href={KLUB.mobitel.href}>{KLUB.mobitel.label}</a></li>
              <li><a href={KLUB.telefon.href}>{KLUB.telefon.label}</a></li>
              <li><a href={`mailto:${KLUB.email}`}>{KLUB.email}</a></li>
              <li><a href={KLUB.shop} target="_blank" rel="noopener">Shop na navijaj.com ↗</a></li>
            </ul>
          </div>
        </div>

        <p className="podnozje__dno">
          <span>© NK Vrapče</span>
          <span>Rezultati i tablica: HNS</span>
          <a href="#vrh">Na vrh ↑</a>
        </p>
      </div>
    </footer>
  );
}
