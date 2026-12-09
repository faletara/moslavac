import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { Kartoni, NaseUtakmice, Strijelci, Tablica } from "@/components/natjecanje/Sekcije";
import TrakaSidara from "@/components/natjecanje/TrakaSidara";
import {
  breadcrumbNatjecanja,
  idIzSluga,
  nazivNatjecanja,
  odlukaSlugaNatjecanja,
  punNaziv,
  putanjaNatjecanja,
  sidraNatjecanja,
  slugNatjecanja,
} from "@/lib/natjecanje";
import { oznakaSezone, sezonaIzNaziva } from "@/lib/sezona";
import { BASE_URL } from "@/lib/siteUrl";
import { natjecanje, natjecanjaSezone, podaciNatjecanja } from "@/lib/stranicaNatjecanja";
import "../natjecanje.css";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica, tablica i utakmice osvježe se jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await natjecanjaSezone()).map((n) => ({ slug: slugNatjecanja(n) }));
}

async function natjecanjeZaSlug(slug: string) {
  const id = idIzSluga(slug);

  return id == null ? null : natjecanje(id);
}

function sezonaNatjecanja(naziv: string): string | null {
  const pocetak = sezonaIzNaziva(naziv);

  return pocetak == null ? null : oznakaSezone(pocetak);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await natjecanjeZaSlug(slug);

  if (!n || odlukaSlugaNatjecanja(slug, n).vrsta === "nema") return {};

  const naziv = punNaziv(n);
  const title = `${naziv}: tablica i utakmice`;
  const sezona = sezonaNatjecanja(n.name);
  const description = `${naziv}${sezona ? `, ${sezona.toLocaleLowerCase("hr")}` : ""}: tablica, utakmice, strijelci i kartoni NK Vrapče.`;

  return {
    title,
    description,
    alternates: { canonical: putanjaNatjecanja(n) },
    openGraph: { type: "website", title: `${title} | NK Vrapče`, description },
    twitter: { card: "summary_large_image", title: `${title} | NK Vrapče`, description },
  };
}

export default async function NatjecanjePage({ params }: Props) {
  const { slug } = await params;
  const n = await natjecanjeZaSlug(slug);
  const odluka = odlukaSlugaNatjecanja(slug, n);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || !n) notFound();

  const { ourTeamId, tablica, utakmice, strijelci, kartoni } = await podaciNatjecanja(n);
  const { naziv, kategorija } = nazivNatjecanja(n);
  const sezona = sezonaNatjecanja(n.name);
  const sidra = sidraNatjecanja({ imaTablicu: tablica.vrsta !== "nema" });

  return (
    <article className="natj">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbNatjecanja(n, BASE_URL)) }}
      />

      <header className="natj-heroj">
        <div className="omot natj-heroj__omot">
          <p className="natj-heroj__vrh">
            <Link href="/" className="natj-heroj__put">
              Početna
            </Link>
            <span className="oznaka natj-heroj__kategorija">{kategorija}</span>
            {sezona && <span className="natj-heroj__sezona">{sezona}</span>}
          </p>
          <h1 className="natj-heroj__naslov">
            {/* riječ se ne lomi na crtici ("ZNS-a") */}
            {naziv.split(" ").map((rijec, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="natj-heroj__rijec">{rijec}</span>
              </Fragment>
            ))}
          </h1>
        </div>
      </header>

      <TrakaSidara sidra={sidra} />

      {tablica.vrsta !== "nema" && <Tablica prikaz={tablica} ourTeamId={ourTeamId} natjecanje={punNaziv(n)} />}
      <NaseUtakmice utakmice={utakmice} ourTeamId={ourTeamId} />
      <div className="natj-sekcija natj-statistika">
        <div className="omot natj-statistika__mreza">
          <Strijelci strijelci={strijelci} utakmice={utakmice} ourTeamId={ourTeamId} />
          <Kartoni kartoni={kartoni} utakmice={utakmice} />
        </div>
      </div>
    </article>
  );
}
