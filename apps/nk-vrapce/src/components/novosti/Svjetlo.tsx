"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";

/**
 * Svjetlo galerije (UI SDK Dialog): fotografija cijela preko ekrana, s
 * prethodnom i sljedećom na gumbima i strelicama tipkovnice. Galerija ga
 * učita tek na prvi klik; zatvaranje vraća fokus na sličicu.
 */
export default function Svjetlo({
  slike,
  naslov,
  indeks,
  otvoreno,
  zatvori,
  pomak,
  slicica,
}: {
  slike: string[];
  naslov: string;
  /** Indeks prikazane fotografije; ostaje i dok se svjetlo zatvara. */
  indeks: number;
  otvoreno: boolean;
  zatvori: () => void;
  pomak: (koliko: number) => void;
  /** Sličica koja je otvorila svjetlo, za povratak fokusa. */
  slicica: () => HTMLElement | null;
}) {
  const ukupno = slike.length;

  return (
    <Dialog open={otvoreno} onOpenChange={(o) => !o && zatvori()}>
      <DialogBackdrop className="svjetlo__pozadina" />
      <DialogContent
        className="svjetlo"
        finalFocus={slicica}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") pomak(-1);

          if (e.key === "ArrowRight") pomak(1);
        }}
      >
        <DialogTitle className="sr">{naslov}</DialogTitle>
        <DialogDescription className="svjetlo__brojac mono">
          Fotografija {indeks + 1} od {ukupno}
        </DialogDescription>
        <div className="svjetlo__okvir">
          <Image
            key={slike[indeks]}
            src={slike[indeks]}
            alt={`${naslov}, fotografija ${indeks + 1}`}
            fill
            sizes="100vw"
            className="svjetlo__slika"
          />
        </div>
        {ukupno > 1 && (
          <>
            <button
              type="button"
              className="svjetlo__gumb svjetlo__gumb--prethodna"
              aria-label="Prethodna fotografija"
              onClick={() => pomak(-1)}
            >
              <ChevronLeft aria-hidden />
            </button>
            <button
              type="button"
              className="svjetlo__gumb svjetlo__gumb--sljedeca"
              aria-label="Sljedeća fotografija"
              onClick={() => pomak(1)}
            >
              <ChevronRight aria-hidden />
            </button>
          </>
        )}
        <DialogClose className="svjetlo__gumb svjetlo__zatvori" aria-label="Zatvori">
          <X aria-hidden />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
