"use client";

import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/sdk/pagination";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StavkaPaginacije } from "@/lib/novosti";

/**
 * Paginacija novosti (UI SDK Pagination) kao prave poveznice: svaka stranica
 * ima svoj URL i radi i prije JavaScripta. Raspored brojeva (`stavke`) i
 * putanje dolaze sa servera. Strelica na kraju je samo znak, bez poveznice.
 */
export default function Paginacija({
  broj,
  stavke,
  putanje,
}: {
  broj: number;
  stavke: StavkaPaginacije[];
  /** Putanja stranice n je `putanje[n - 1]`. */
  putanje: string[];
}) {
  const ukupno = putanje.length;

  return (
    <Pagination
      className="paginacija"
      aria-label="Stranice novosti"
      page={broj}
      pageCount={ukupno}
      getHref={(n) => putanje[n - 1]}
    >
      <PaginationList className="paginacija__popis">
        <PaginationItem>
          {broj > 1 ? (
            <PaginationPrevious rel="prev" className="paginacija__strelica" aria-label="Prethodna stranica">
              <ChevronLeft aria-hidden />
            </PaginationPrevious>
          ) : (
            <span className="paginacija__strelica paginacija__strelica--ne" aria-hidden>
              <ChevronLeft />
            </span>
          )}
        </PaginationItem>
        {stavke.map((s, i) => (
          <PaginationItem key={`${s}-${i}`}>
            {s === "…" ? (
              <PaginationEllipsis className="paginacija__rupa" />
            ) : (
              <PaginationLink page={s} className="paginacija__broj" aria-label={`Stranica ${s}`} />
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          {broj < ukupno ? (
            <PaginationNext rel="next" className="paginacija__strelica" aria-label="Sljedeća stranica">
              <ChevronRight aria-hidden />
            </PaginationNext>
          ) : (
            <span className="paginacija__strelica paginacija__strelica--ne" aria-hidden>
              <ChevronRight />
            </span>
          )}
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}
