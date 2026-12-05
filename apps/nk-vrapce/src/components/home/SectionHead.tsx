interface SectionHeadProps {
  label: string;
  title: string;
  titleId: string;
  /** Poveznica desno od naslova, npr. vanjska karta ili trgovina. */
  link?: { href: string; label: string };
  /**
   * Lijevi stupac: plava traka staje na rubu stupca umjesto da ide do ruba
   * stranice.
   */
  inColumn?: boolean;
}

/**
 * Zaglavlje sekcije: oznaka na plavoj traci u obliku slova L, ispod naslov.
 */
export default function SectionHead({ label, title, titleId, link, inColumn }: SectionHeadProps) {
  const rightEdge = inColumn
    ? "-right-4 tab:right-0"
    : "right-[calc(var(--rub)*-1)]";

  return (
    <div className="relative pt-[84px] tab:pt-[104px]">
      <span
        aria-hidden
        className={`zrno-plava absolute top-0 left-[30%] h-[42px] tab:left-[40%] tab:h-[50px] ${rightEdge}`}
      />
      <span
        aria-hidden
        className={`zrno-plava absolute top-0 h-[72px] w-[22px] tab:h-[88px] tab:w-[34px] ${rightEdge}`}
      />
      <p className="oznaka absolute -top-4 left-[30%] tab:left-[40%]">
        <span className="tip-label">{label}</span>
      </p>
      <div className="flex flex-col gap-2.5 tab:flex-row tab:items-baseline tab:justify-between tab:gap-6">
        <h2 className="tip-h2" id={titleId}>
          {title}
        </h2>
        {link && (
          <a className="poveznica self-start whitespace-nowrap tab:self-auto" href={link.href}>
            {link.label}
          </a>
        )}
      </div>
    </div>
  );
}
