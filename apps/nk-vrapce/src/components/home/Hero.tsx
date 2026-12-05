import Image from "next/image";
import type { Facility, Match } from "@/types/hns";
import type { News } from "@/types/news";
import { competitionLabel, formatMatchDay, formatRound, shortTeamName } from "@/lib/format";
import Crest from "./Crest";

interface HeroProps {
  lastSenior: Match | null;
  venue: Facility | null;
  scorers: string[];
  report: News | null;
  ourTeamId: number;
}

/**
 * Igralište preko cijelog prvog ekrana. Naslov stoji u plohama na nebu, a
 * kartica sa zadnjom utakmicom seniora u donjem desnom kutu.
 */
export default function Hero({ lastSenior, venue, scorers, report, ourTeamId }: HeroProps) {
  return (
    <section className="relative" aria-labelledby="hero-naslov">
      <Image
        src="/stadion.jpg"
        alt="Igralište NK Vrapče: plava sjedala na tribini, žuta ograda i jesenska stabla iza terena"
        width={2528}
        height={1684}
        sizes="100vw"
        preload
        className="h-[calc(100svh-40px)] min-h-[480px] w-full object-cover object-[30%_50%] tab:min-h-[520px] tab:object-[50%_40%]"
      />
      <h1
        id="hero-naslov"
        className="absolute top-24 left-(--rub) grid grid-cols-[auto] justify-start justify-items-start text-[60px] leading-none font-bold tracking-[-.02em] italic tab:top-[150px] tab:grid-cols-[auto_auto] tab:text-[min(104px,9vw)] desk:text-[128px]"
      >
        <span className="ploha whitespace-nowrap pt-2.5 pr-[18px] pb-[9px] pl-3.5 tab:pt-[18px] tab:pr-9 tab:pb-4 tab:pl-7">
          NK Vrapče
        </span>{" "}
        <span className="col-span-full ml-10 bg-zuta pt-2.5 pr-[18px] pb-[9px] pl-3.5 whitespace-nowrap text-plava tab:ml-[72px] tab:pt-[18px] tab:pr-9 tab:pb-4 tab:pl-7">
          1938.
        </span>
      </h1>
      {lastSenior && (
        <LastMatchCard
          match={lastSenior}
          venue={venue}
          scorers={scorers}
          report={report}
          ourTeamId={ourTeamId}
        />
      )}
    </section>
  );
}

function LastMatchCard({
  match,
  venue,
  scorers,
  report,
  ourTeamId,
}: {
  match: Match;
  venue: Facility | null;
  scorers: string[];
  report: News | null;
  ourTeamId: number;
}) {
  const label = competitionLabel(match.competition?.name ?? "");
  const round = formatRound(match.round);
  const home = match.homeTeam ? shortTeamName(match.homeTeam.name) : "";
  const away = match.awayTeam ? shortTeamName(match.awayTeam.name) : "";
  const info = [
    [label.competition, round].filter(Boolean).join(", "),
    match.kickoffAtUtcMs != null ? formatMatchDay(match.kickoffAtUtcMs) : null,
    venue?.name,
  ]
    .filter(Boolean)
    .join(" · ");

  const content = (
    <>
      <p className="text-xs leading-4 font-bold tracking-[.05em] uppercase">
        Zadnja utakmica seniora
      </p>
      <p className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 tabular-nums">
        <span className="flex items-center gap-2 text-[13px] leading-[18px] font-bold uppercase tab:gap-2.5 tab:text-[15px]">
          <Crest team={match.homeTeam} ourTeamId={ourTeamId} size={40} className="size-[34px] flex-none tab:size-10" />
          {home}
        </span>
        <span className="text-[40px] leading-none font-bold tracking-[-.01em] italic tab:text-5xl">
          {match.score.home.current ?? "–"}
          <span aria-hidden="true">:</span>
          <span className="sr-only"> prema </span>
          {match.score.away.current ?? "–"}
        </span>
        <span className="flex flex-row-reverse items-center gap-2 text-[13px] leading-[18px] font-bold uppercase tab:gap-2.5 tab:text-[15px]">
          <Crest team={match.awayTeam} ourTeamId={ourTeamId} size={40} className="size-[34px] flex-none tab:size-10" />
          {away}
        </span>
      </p>
      <p className="mt-3.5 border-t-2 border-crta pt-3 text-[13px] leading-[18px] font-medium">
        {info}
      </p>
      {scorers.length > 0 && (
        <p className="mt-0.5 text-[13px] leading-[18px] font-bold">{scorers.join(", ")}</p>
      )}
    </>
  );

  const className =
    "group absolute right-[30px] bottom-[74px] left-4 z-1 border-2 border-plava bg-bijela px-4 pt-3.5 pb-4 text-plava shadow-[10px_10px_0_var(--color-zuta)] tab:right-(--rub) tab:bottom-24 tab:left-auto tab:w-[420px] tab:px-[22px] tab:pt-[18px] tab:pb-5 tab:shadow-[14px_14px_0_var(--color-zuta)]";

  if (report) {
    return (
      <a
        href="#novosti"
        className={`${className} [&_p:nth-of-type(n+3)]:underline-offset-[3px] hover:[&_p:nth-of-type(n+3)]:underline`}
      >
        {content}
      </a>
    );
  }

  return <div className={className}>{content}</div>;
}
