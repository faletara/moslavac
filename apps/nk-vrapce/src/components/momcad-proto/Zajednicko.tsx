import Mrvice from "@/components/zajednicko/Mrvice";
import TaboviKategorija from "@/components/zajednicko/TaboviKategorija";
import { slugify } from "@/lib/helpers/slug";
import type { KategorijaKadra } from "@/lib/kadar";
import { putanjaProto, type Smjer } from "./model";

export function KategorijeProto({ smjer, kategorije, aktivna }: { smjer: Smjer; kategorije: KategorijaKadra[]; aktivna: string }) {
  if (kategorije.length < 2) return null;

  return (
    <TaboviKategorija
      aktivna={aktivna}
      stavke={kategorije.map((k) => ({ kljuc: k.slug, naziv: k.naziv, href: putanjaProto(smjer, k) }))}
    />
  );
}

export function MrviceKadra({ kategorija, className }: { kategorija: KategorijaKadra; className?: string }) {
  return (
    <Mrvice
      className={className}
      stavke={[
        { naziv: "Početna", href: "/" },
        ...(kategorija.slug === "seniori"
          ? [{ naziv: "Momčad" }]
          : [{ naziv: "Momčad", href: "/momcad" }, { naziv: kategorija.naziv }]),
      ]}
    />
  );
}

export function slugGrupe(naziv: string): string {
  return slugify(naziv);
}

/** Brojka ili crtica s tekstom za čitač ekrana. */
export function Vrijednost({ v }: { v: number | null }) {
  return v != null ? (
    <>{v.toLocaleString("hr")}</>
  ) : (
    <>
      <span aria-hidden>–</span>
      <span className="sr">nije poznato</span>
    </>
  );
}

/** Grupa bez pozicije iz CMS-a ("Igrači") uz filtar "Svi igrači" čita se kao "Ostali". */
export function nazivGrupe(naziv: string): string {
  return naziv === "Igrači" ? "Ostali" : naziv;
}
