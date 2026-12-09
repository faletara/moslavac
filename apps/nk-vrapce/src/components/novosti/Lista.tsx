import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import { breadcrumbListe, putanjaStranice, stavkePaginacije } from "@/lib/novosti";
import { BASE_URL } from "@/lib/siteUrl";
import type { News } from "@/types/news";
import Kartica from "./Kartica";
import "./novosti.css";

function Paginacija({ broj, ukupno }: { broj: number; ukupno: number }) {
  if (ukupno <= 1) return null;

  return (
    <Pagination className="paginacija" aria-label="Stranice novosti">
      <PaginationContent className="paginacija__popis">
        <PaginationItem>
          {broj > 1 ? (
            <PaginationLink
              href={putanjaStranice(broj - 1)}
              rel="prev"
              className="paginacija__strelica"
              aria-label="Prethodna stranica"
            >
              <ChevronLeft aria-hidden />
            </PaginationLink>
          ) : (
            <span className="paginacija__strelica paginacija__strelica--ne" aria-hidden>
              <ChevronLeft />
            </span>
          )}
        </PaginationItem>
        {stavkePaginacije(broj, ukupno).map((s, i) => (
          <PaginationItem key={`${s}-${i}`}>
            {s === "…" ? (
              <span className="paginacija__rupa" aria-hidden>
                …
              </span>
            ) : (
              <PaginationLink
                href={putanjaStranice(s)}
                isActive={s === broj}
                className="paginacija__broj"
                aria-label={`Stranica ${s}`}
              >
                {s}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          {broj < ukupno ? (
            <PaginationLink
              href={putanjaStranice(broj + 1)}
              rel="next"
              className="paginacija__strelica"
              aria-label="Sljedeća stranica"
            >
              <ChevronRight aria-hidden />
            </PaginationLink>
          ) : (
            <span className="paginacija__strelica paginacija__strelica--ne" aria-hidden>
              <ChevronRight />
            </span>
          )}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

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
        <Paginacija broj={broj} ukupno={ukupno} />
      </div>
    </div>
  );
}
