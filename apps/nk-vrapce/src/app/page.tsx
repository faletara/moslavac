import type { Metadata } from "next";
import ComeToGround from "@/components/home/ComeToGround";
import Contact from "@/components/home/Contact";
import Fans from "@/components/home/Fans";
import Hero from "@/components/home/Hero";
import History from "@/components/home/History";
import News from "@/components/home/News";
import Schedule from "@/components/home/Schedule";
import School from "@/components/home/School";
import ShopSection from "@/components/home/ShopSection";
import Standings from "@/components/home/Standings";
import { getHomeData } from "@/lib/home";
import { getTenant } from "@/lib/payload/getTenant";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  const name = tenant.displayName;
  const description = `Službena stranica ${name} – raspored utakmica, rezultati, tablica, vijesti i sve o klubu.`;

  return {
    description,
    alternates: { canonical: "/" },
    openGraph: { description },
    twitter: { description },
  };
}

export default async function HomePage() {
  const data = await getHomeData();
  const venueOf = (id: number | null | undefined) =>
    id != null ? (data.venues.get(id) ?? null) : null;

  return (
    <>
      <Hero
        lastSenior={data.lastSenior}
        venue={venueOf(data.lastSenior?.id)}
        scorers={data.lastSeniorScorers}
        report={data.lastSeniorReport}
        ourTeamId={data.ourTeamId}
      />
      <News lead={data.leadNews} more={data.moreNews} />

      {/* Utakmice i tablica: dva neovisna stupca, na mobitelu jedan ispod drugog. */}
      <div className="grid grid-cols-1 items-start gap-x-(--razmak) px-(--rub) tab:grid-cols-2">
        <div className="min-w-0">
          <Schedule
            lastSenior={data.lastSenior}
            nextSenior={data.nextSenior}
            schedule={data.schedule}
            venues={data.venues}
            ourTeamId={data.ourTeamId}
          />
        </div>
        <div className="min-w-0">
          <Standings rows={data.standings} ourTeamId={data.ourTeamId} />
          <ComeToGround
            schedule={data.schedule}
            venues={data.venues}
            ourFacilityId={data.ourFacilityId}
          />
        </div>
      </div>

      <Fans />
      {data.shop && <ShopSection shop={data.shop} />}
      <School />
      <History />
      <Contact />
    </>
  );
}
