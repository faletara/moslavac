import { datotekaKalendara, icsKalendara, imeKalendara } from "@/lib/kalendar";
import { getTenant } from "@/lib/payload/getTenant";
import { kategorijaUtakmice } from "@/lib/raspored";
import { BASE_URL } from "@/lib/siteUrl";
import { raspored, utakmiceSezone } from "@/lib/stranicaUtakmice";

// Isti rok kao stranice rasporeda (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

/** `vrapce.ics` i po jedan feed za svaku kategoriju aktivne sezone. */
export async function generateStaticParams(): Promise<{ datoteka: string }[]> {
  const { kategorije } = await raspored(null);

  return [null, ...kategorije].map((k) => ({ datoteka: imeKalendara(k) }));
}

/** Pretplata na kalendar: sve utakmice sezone jedne kategorije ili svih, UID po HNS id-ju. */
export async function GET(_req: Request, { params }: { params: Promise<{ datoteka: string }> }) {
  const feed = datotekaKalendara((await params).datoteka);

  if (!feed) return new Response("Kalendar nije pronađen", { status: 404 });

  const { kategorija } = feed;
  const [sezona, tenant] = await Promise.all([utakmiceSezone(), getTenant()]);
  const utakmice = kategorija ? sezona.filter((m) => kategorijaUtakmice(m)?.slug === kategorija.slug) : sezona;
  const ics = icsKalendara(utakmice, {
    baseUrl: BASE_URL,
    klub: tenant.displayName,
    naziv: `${tenant.displayName} — ${kategorija ? kategorija.naziv : "utakmice"}`,
    sada: Date.now(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${imeKalendara(kategorija)}"`,
    },
  });
}
