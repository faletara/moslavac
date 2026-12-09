import Link from "next/link";
import { breadcrumbListe, putanjaStranice, stavkePaginacije } from "@/lib/novosti";
import { BASE_URL } from "@/lib/siteUrl";
import type { News } from "@/types/news";
import Kartica from "./Kartica";
import Paginacija from "./Paginacija";
import "./novosti.css";

/**
 * Lista novosti, smjer B (Union): noćnoplava traka s naslovom, pa gusta
 * mreža (4 stupca na desktopu, 1 na mobitelu). Prva novost na stranici je
 * plakat preko dva stupca. Paginacija brojevima, svaka stranica svoj URL.
 */
export default function Lista({ novosti, broj, ukupno }: { novosti: News[]; broj: number; ukupno: number }) {
  const [prva, ...ostale] = novosti;

  return (
    <div className="nov">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbListe(broj, BASE_URL)) }}
      />
      <header className="nov-heroj">
        <div className="omot nov-heroj__omot">
          <p className="nov-heroj__put">
            <Link href="/">Početna</Link>
          </p>
          <h1 className="nov-heroj__naslov">Novosti</h1>
          {ukupno > 1 && (
            <p className="nov-heroj__stranica mono">
              Stranica {broj} od {ukupno}
            </p>
          )}
        </div>
      </header>

      <div className="omot nov__tijelo">
        {prva ? (
          <div className="nov-mreza">
            <Kartica n={prva} istaknuta priority />
            {ostale.map((n) => (
              <Kartica key={n.id} n={n} />
            ))}
          </div>
        ) : (
          <div className="prazno">
            <span className="prazno__znak" aria-hidden>
              0
            </span>
            <p>Novosti se pojavljuju ovdje čim ih klub objavi.</p>
          </div>
        )}
        {ukupno > 1 && (
          <Paginacija
            broj={broj}
            stavke={stavkePaginacije(broj, ukupno)}
            putanje={Array.from({ length: ukupno }, (_, i) => putanjaStranice(i + 1))}
          />
        )}
      </div>
    </div>
  );
}
