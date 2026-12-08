import type { Metadata } from "next";
import Dodi from "@/components/home/Dodi";
import Heroj from "@/components/home/Heroj";
import Momcad from "@/components/home/Momcad";
import Novosti from "@/components/home/Novosti";
import Raspored from "@/components/home/Raspored";
import Sezona from "@/components/home/Sezona";
import Shop from "@/components/home/Shop";
import Skola from "@/components/home/Skola";
import Tribina from "@/components/home/Tribina";
import { getHomeData, sekcije as dostupneSekcije } from "@/lib/home";
import { getTenant } from "@/lib/payload/getTenant";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  const description = `${tenant.displayName}, kvartovski klub s Aleje Bologne od 1938. Raspored, rezultati i tablica seniora, škola nogometa, Lunatics od 1993.`;

  return {
    description,
    alternates: { canonical: "/" },
    openGraph: { description },
    twitter: { description },
  };
}

export default async function HomePage() {
  const data = await getHomeData();
  const sekcije = dostupneSekcije(data);
  const { ourTeamId, sezona } = data;

  return (
    <>
      <Heroj
        stanje={data.heroj}
        igraliste={data.herojIgraliste}
        ourTeamId={ourTeamId}
        sekcije={sekcije}
      />
      {sekcije.has("novosti") && <Novosti vijesti={data.news} />}
      {sekcije.has("sezona") && sezona && <Sezona sezona={sezona} ourTeamId={ourTeamId} />}
      {sekcije.has("raspored") && data.raspored && <Raspored raspored={data.raspored} ourTeamId={ourTeamId} />}
      {sekcije.has("shop") && data.shop && <Shop shop={data.shop} />}
      {sekcije.has("momcad") && <Momcad igraci={data.igraci} />}
      <Tribina />
      <Skola uzrasti={data.uzrasti} />
      <Dodi />
    </>
  );
}
