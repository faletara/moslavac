import Image from "next/image";
import Link from "next/link";
import { formatDatum, naslovVijesti } from "@/lib/format";
import { putanjaNovosti } from "@/lib/novosti";
import type { News } from "@/types/news";

function Slika({ n, sizes, priority }: { n: News; sizes: string; priority: boolean }) {
  return (
    <div className={`kartica__slika${n.thumbnailPath ? "" : " kartica__slika--grb"}`}>
      {n.thumbnailPath ? (
        <Image
          src={n.thumbnailPath}
          alt=""
          fill
          sizes={sizes}
          preload={priority}
          fetchPriority={priority ? "high" : undefined}
        />
      ) : (
        <Image src="/grb-336.webp" alt="" width={336} height={340} sizes="120px" />
      )}
    </div>
  );
}

/**
 * Kartica novosti kao kod Uniona: slika 4:3, datum, naslov. Istaknuta
 * (prva na stranici liste) je plakat preko dva stupca s naslovom i sažetkom
 * preko fotke, kao glavna vijest na početnoj.
 */
export default function Kartica({
  n,
  istaknuta = false,
  naslov: Naslov = "h2",
  priority = false,
}: {
  n: News;
  istaknuta?: boolean;
  naslov?: "h2" | "h3";
  priority?: boolean;
}) {
  return (
    <article className={`kartica${istaknuta ? " kartica--istaknuta" : ""}`}>
      <Link href={putanjaNovosti(n)} className="kartica__veza" prefetch={false}>
        <Slika
          n={n}
          sizes={
            istaknuta
              ? "(min-width: 1024px) 50vw, 100vw"
              : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          }
          priority={priority}
        />
        <div className="kartica__tekst">
          <time className="kartica__datum" dateTime={n.date}>
            {formatDatum(Date.parse(n.date))}
          </time>
          <Naslov className="kartica__naslov">{naslovVijesti(n.title)}</Naslov>
          {istaknuta && n.excerpt && <p className="kartica__sazetak">{n.excerpt}</p>}
        </div>
      </Link>
    </article>
  );
}
