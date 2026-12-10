import Link from "next/link";
import type { KategorijaKadra } from "@/lib/kadar";
import { SENIORI } from "@/lib/stranicaKadra";
import { kadarKategorije, kategorijeSezone, type PodaciKadra } from "@/lib/stranicaMomcadi";
import { NAZIV_SMJERA, PRAZNO, putanjaProto, SMJEROVI, type Smjer } from "./model";
import SmjerA from "./SmjerA";
import SmjerB from "./SmjerB";
import SmjerC from "./SmjerC";
import SmjerD from "./SmjerD";
import "./proto.css";

export interface PropsSmjera {
  smjer: Smjer;
  podaci: PodaciKadra;
  kategorije: KategorijaKadra[];
}

export function jeSmjer(s: string): s is Smjer {
  return (SMJEROVI as readonly string[]).includes(s);
}

/**
 * Podaci prototipa: prava kategorija, ili `prazno` (seniori bez igrača i
 * bez utakmica) za prikaz praznog stanja.
 */
export async function podaciProto(slug: string): Promise<{ podaci: PodaciKadra; kategorije: KategorijaKadra[] } | null> {
  const kategorije = await kategorijeSezone();

  if (slug === PRAZNO) {
    const k: KategorijaKadra = { naziv: "Prazna kategorija", slug: PRAZNO, natjecanja: [] };

    return {
      kategorije,
      podaci: { kategorija: k, grupe: [], odigrano: false, sezona: (await kadarKategorije(SENIORI)).sezona, zadnja: null, sljedeca: null, ourTeamId: 0 },
    };
  }

  const kategorija = kategorije.find((k) => k.slug === slug) ?? (slug === "seniori" ? SENIORI : null);

  return kategorija ? { kategorije, podaci: await kadarKategorije(kategorija) } : null;
}

/** Plutajući birač smjera, samo u prototipu. */
function BiracSmjera({ smjer, slug }: { smjer: Smjer; slug: string }) {
  return (
    <nav className="proto-birac" aria-label="Smjer prototipa">
      {SMJEROVI.map((s) => (
        <Link
          key={s}
          href={putanjaProto(s, { slug })}
          aria-current={s === smjer ? "page" : undefined}
          title={NAZIV_SMJERA[s]}
          prefetch={false}
        >
          {s.toUpperCase()}
        </Link>
      ))}
      <Link href={putanjaProto(smjer, { slug: PRAZNO })} aria-current={slug === PRAZNO ? "page" : undefined} prefetch={false}>
        0
      </Link>
    </nav>
  );
}

export default function ProtoMomcad(p: PropsSmjera) {
  const Smjer = { a: SmjerA, b: SmjerB, c: SmjerC, d: SmjerD }[p.smjer];

  return (
    <>
      <Smjer {...p} />
      <BiracSmjera smjer={p.smjer} slug={p.podaci.kategorija.slug} />
    </>
  );
}
