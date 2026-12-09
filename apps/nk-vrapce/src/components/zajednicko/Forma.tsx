import { ISHOD } from "@/lib/format";
import type { MatchOutcome } from "@/types/hns";

const PET = 5;

/**
 * Forma kao pet pločica P/N/I, najstarija lijevo. Kad je odigrano manje od
 * pet utakmica, prazna mjesta stoje lijevo, pa se forma svugdje čita isto.
 */
export function Forma({ forma, className = "" }: { forma: MatchOutcome[]; className?: string }) {
  const zadnjih = forma.slice(-PET);
  const prazno = PET - zadnjih.length;

  return (
    <span className={`mforma ${className}`}>
      <span className="sr">Forma, zadnjih {zadnjih.length}: </span>
      {Array.from({ length: prazno }, (_, i) => (
        <span key={`p${i}`} className="mforma__k mforma__k--prazno" aria-hidden />
      ))}
      {zadnjih.map((f, i) => (
        <span key={i} className={`mforma__k forma__k--${ISHOD[f].slovo}`} title={ISHOD[f].rijec}>
          <span aria-hidden>{ISHOD[f].slovo}</span>
          <span className="sr">
            {ISHOD[f].rijec}
            {i < zadnjih.length - 1 ? ", " : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Ključ slova P/N/I; stoji uz svaki prikaz forme ili ishoda. I je u monospaceu, pa se ne čita kao 1. */
export function LegendaForme({
  className = "",
  dodatno = [],
}: {
  className?: string;
  /** Ostale oznake retka, npr. D/G za doma i u gostima. */
  dodatno?: { znak: string; opis: string }[];
}) {
  return (
    <dl className={`legenda ${className}`} aria-label={dodatno.length > 0 ? "Oznake u rezultatima" : "Ishodi utakmica"}>
      {(["W", "D", "L"] as const).map((k) => (
        <div key={k}>
          <dt className={`mforma__k forma__k--${ISHOD[k].slovo}`}>{ISHOD[k].slovo}</dt>
          <dd>{ISHOD[k].rijec}</dd>
        </div>
      ))}
      {dodatno.map((d) => (
        <div key={d.znak}>
          <dt className="legenda__znak">{d.znak}</dt>
          <dd>{d.opis}</dd>
        </div>
      ))}
    </dl>
  );
}
