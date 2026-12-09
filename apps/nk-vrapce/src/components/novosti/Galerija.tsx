"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/**
 * Galerija članka: mreža kvadratnih sličica, a klik otvara fotografiju
 * cijelu u dijalogu (shadcn) s prethodnom i sljedećom, i strelicama na
 * tipkovnici.
 */
export default function Galerija({ slike, naslov }: { slike: string[]; naslov: string }) {
  const [otvorena, setOtvorena] = useState<number | null>(null);
  const ukupno = slike.length;

  const pomak = useCallback(
    (koliko: number) => setOtvorena((i) => (i == null ? i : (i + koliko + ukupno) % ukupno)),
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
              onClick={() => setOtvorena(i)}
            >
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={otvorena != null} onOpenChange={(o) => !o && setOtvorena(null)}>
        <DialogContent
          showCloseButton={false}
          className="svjetlo"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") pomak(-1);

            if (e.key === "ArrowRight") pomak(1);
          }}
        >
          <DialogTitle className="sr">{naslov}</DialogTitle>
          <DialogDescription className="svjetlo__brojac mono">
            Fotografija {(otvorena ?? 0) + 1} od {ukupno}
          </DialogDescription>
          {otvorena != null && (
            <div className="svjetlo__okvir">
              <Image
                key={slike[otvorena]}
                src={slike[otvorena]}
                alt={`${naslov}, fotografija ${otvorena + 1}`}
                fill
                sizes="100vw"
                className="svjetlo__slika"
              />
            </div>
          )}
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
    </>
  );
}
