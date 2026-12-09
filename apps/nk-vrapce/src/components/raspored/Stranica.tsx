import type { Metadata } from "next";
import { getHnsTeamId } from "@/lib/hns/client";
import { metaRasporeda, rasporedJsonLd, type Kategorija } from "@/lib/raspored";
import { metaStranice } from "@/lib/seo";
import { BASE_URL } from "@/lib/siteUrl";
import { naTabliciKategorije } from "@/lib/stranicaNatjecanja";
import { raspored } from "@/lib/stranicaUtakmice";
import Raspored from "./Raspored";

/** Naslov, opis i kanonski URL `/utakmice` ili stranice kategorije. */
export async function metadataRasporeda(kategorija: Kategorija | null): Promise<Metadata> {
  const { sezona } = await raspored(kategorija?.slug ?? null);
  const { title, description, canonical } = metaRasporeda(kategorija, sezona);

  // kategorija ima svoju OG karticu (`utakmice/[slug]/opengraph-image`), `/utakmice` sliku sajta
  return metaStranice({ naslov: title, opis: description, putanja: canonical, slikaSajta: !kategorija });
}

/** `/utakmice` (bez kategorije) i `/utakmice/<kategorija>`: podaci, JSON-LD i stranica. */
export default async function StranicaRasporeda({ kategorija }: { kategorija: Kategorija | null }) {
  const [model, teamId, naTablici] = await Promise.all([
    raspored(kategorija?.slug ?? null),
    getHnsTeamId(),
    kategorija ? naTabliciKategorije(kategorija.slug) : null,
  ]);
  const utakmice = [...model.nadolazece, ...model.odigrane].flatMap((g) => g.utakmice);
  const jsonLd = rasporedJsonLd({ kategorija, utakmice, baseUrl: BASE_URL });

  return (
    <>
      {jsonLd.map((node) => (
        <script
          key={node["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }}
        />
      ))}
      <Raspored model={model} kategorija={kategorija} ourTeamId={Number(teamId)} naTablici={naTablici} />
    </>
  );
}
