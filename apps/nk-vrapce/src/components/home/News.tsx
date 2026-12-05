import Image from "next/image";
import type { News as NewsItem } from "@/types/news";
import { formatNewsDate } from "@/lib/format";

interface NewsProps {
  lead: NewsItem | null;
  more: NewsItem[];
}

/**
 * Glavna vijest je široka fotka s naslovom na plavoj plohi preko donjeg ruba,
 * ispod nje tri sljedeće. Svaka vijest nosi samo datum i naslov. Aplikacija
 * nema stranicu vijesti, pa vijesti nisu poveznice.
 */
export default function News({ lead, more }: NewsProps) {
  if (!lead && more.length === 0) return null;

  return (
    <section className="px-(--rub) pt-10 tab:pt-14" id="novosti" aria-labelledby="novosti-naslov">
      <h2 className="tip-h2" id="novosti-naslov">
        Novosti
      </h2>

      {lead?.thumbnailPath && (
        <article className="relative -mx-4 mt-5 tab:mx-0 tab:mt-7">
          <Image
            src={lead.thumbnailPath}
            alt=""
            width={1280}
            height={640}
            sizes="(width >= 761px) calc(100vw - 80px), 100vw"
            className="aspect-[4/5] w-full object-cover object-[50%_80%] tab:aspect-[16/8] tab:object-[50%_42%]"
          />
          <div className="absolute bottom-4 left-0 max-w-[calc(100%-24px)] tab:bottom-8 tab:max-w-[min(1000px,80%)]">
            <p className="ml-4 inline-block bg-zuta px-2.5 pt-1.5 pb-1 text-[13px] leading-5 font-bold text-plava tabular-nums tab:ml-0 tab:px-3.5 tab:pt-2 tab:pb-1.5 tab:text-[15px]">
              <time dateTime={lead.date}>{formatNewsDate(lead.date)}</time>
            </p>
            <h3 className="text-[34px] leading-[1.22] font-bold tracking-[-.015em] text-balance italic tab:text-[clamp(48px,5vw,76px)] tab:leading-[1.18]">
              <span className="ploha box-decoration-clone pt-[3px] pr-3 pb-[5px] pl-4 tab:pt-1 tab:pr-6 tab:pb-1.5 tab:pl-5">
                {lead.title}
              </span>
            </h3>
          </div>
        </article>
      )}

      {more.length > 0 && (
        <ol className="mt-5 grid grid-cols-1 gap-x-6 tab:mt-8 tab:grid-cols-3 desk:gap-x-8">
          {more.map((item) => (
            <li key={item.id} className="border-b-2 border-crta tab:border-b-0">
              <article className="grid grid-cols-[124px_1fr] grid-rows-[auto_auto_1fr] items-start gap-x-3.5 py-4 tab:block tab:py-0">
                {item.thumbnailPath ? (
                  <Image
                    src={item.thumbnailPath}
                    alt=""
                    width={600}
                    height={400}
                    sizes="(width >= 761px) 33vw, 124px"
                    className="row-span-3 aspect-square w-full object-cover tab:aspect-[3/2]"
                  />
                ) : (
                  <div className="ploha row-span-3 grid aspect-square w-full place-items-center tab:aspect-[3/2]">
                    <Image
                      src="/grb-hd.png"
                      alt=""
                      width={506}
                      height={512}
                      sizes="120px"
                      className="w-1/2 max-w-[120px] tab:w-1/4"
                    />
                  </div>
                )}
                <p className="mt-0.5 text-sm leading-5 font-medium tabular-nums tab:mt-3.5">
                  <time dateTime={item.date}>{formatNewsDate(item.date)}</time>
                </p>
                <h3 className="mt-1.5 text-[19px] leading-[23px] font-bold text-balance italic tab:text-[21px] tab:leading-[26px] desk:text-[25px] desk:leading-[30px]">
                  {item.title}
                </h3>
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
