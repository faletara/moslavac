"use client";

import { Children, useEffect, useState, type ReactNode } from "react";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";

/**
 * Vrpca kartica (shadcn Carousel / Embla) za Momčad i Shop: naslov gore, kartice
 * koje se vuku, ispod traka napretka i strelice. Na desktopu se vidi 4,5 kartice,
 * na mobitelu 1,5, pa odrezana kartica pokazuje da ima još.
 */
export default function Vrpca({
  glava,
  label,
  stavka,
  children,
}: {
  glava: ReactNode;
  /** Opis vrpce za čitač ekrana. */
  label: string;
  /** Množina za strelice: "Prethodni igrači", "Sljedeći igrači". */
  stavka: { prethodni: string; sljedeci: string };
  children: ReactNode;
}) {
  const [api, setApi] = useState<CarouselApi>();
  const [napredak, setNapredak] = useState(0);
  const [mozeNazad, setMozeNazad] = useState(false);
  const [mozeNaprijed, setMozeNaprijed] = useState(false);

  useEffect(() => {
    if (!api) return;
    const osvjezi = () => {
      setNapredak(Math.max(0, Math.min(1, api.scrollProgress())));
      setMozeNazad(api.canScrollPrev());
      setMozeNaprijed(api.canScrollNext());
    };
    osvjezi();
    api.on("scroll", osvjezi).on("reInit", osvjezi).on("select", osvjezi);
    return () => {
      api.off("scroll", osvjezi).off("reInit", osvjezi).off("select", osvjezi);
    };
  }, [api]);

  return (
    <Carousel
      setApi={setApi}
      opts={{ align: "start", containScroll: "trimSnaps", dragFree: true, slidesToScroll: "auto" }}
      className="vrpca"
      aria-label={label}
    >
      {glava}

      <CarouselContent className="vrpca__niz" data-p="vrpca">
        {Children.map(children, (dijete) => (
          <CarouselItem className="vrpca__mjesto">{dijete}</CarouselItem>
        ))}
      </CarouselContent>

      <div className="vrpca__dno">
        <div className="vrpca__napredak" aria-hidden>
          <span style={{ transform: `scaleX(${Math.max(napredak, 0.08)})` }} />
        </div>
        <button type="button" className="vrpca__strelica" aria-label={stavka.prethodni} disabled={!mozeNazad} onClick={() => api?.scrollPrev()}>
          <span aria-hidden>←</span>
        </button>
        <button type="button" className="vrpca__strelica" aria-label={stavka.sljedeci} disabled={!mozeNaprijed} onClick={() => api?.scrollNext()}>
          <span aria-hidden>→</span>
        </button>
      </div>
    </Carousel>
  );
}
