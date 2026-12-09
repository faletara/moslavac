import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@/components/sdk/carousel";
import { Children, type ReactNode } from "react";

/**
 * Vrpca kartica (UI SDK Carousel) za Momčad i Shop: naslov gore, kartice
 * koje se vuku, ispod traka napretka i strelice. Na desktopu se vidi 4,5 kartice,
 * na mobitelu 1,5, pa odrezana kartica pokazuje da ima još. Traka napretka
 * čita `--carousel-progress`, bez ponovnog renderiranja.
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
  const djeca = Children.toArray(children);

  return (
    <Carousel align="start" slidesPerPage="auto" dragFree className="vrpca" aria-label={label}>
      {glava}

      <CarouselViewport className="vrpca__okno">
        <CarouselContent className="vrpca__niz" data-p="vrpca">
          {djeca.map((dijete, i) => (
            <CarouselItem key={i} className="vrpca__mjesto" aria-label={`${i + 1} od ${djeca.length}`}>
              {dijete}
            </CarouselItem>
          ))}
        </CarouselContent>
      </CarouselViewport>

      <div className="vrpca__dno">
        <div className="vrpca__napredak" aria-hidden>
          <span />
        </div>
        <CarouselPrevious className="vrpca__strelica" aria-label={stavka.prethodni}>
          <span aria-hidden>←</span>
        </CarouselPrevious>
        <CarouselNext className="vrpca__strelica" aria-label={stavka.sljedeci}>
          <span aria-hidden>→</span>
        </CarouselNext>
      </div>
    </Carousel>
  );
}
