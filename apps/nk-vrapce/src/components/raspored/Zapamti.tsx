"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { putanjaRasporeda, type Kategorija } from "@/lib/raspored";

/**
 * Zapamćena kategorija živi samo u pregledniku: stranica kategorije je
 * zapiše, a `/utakmice` ponudi prečac bez redirecta, pa Googlebot uvijek vidi
 * kanonsku stranicu. Spremište može biti nedostupno (privatni prozor), pa
 * svaki pristup ide kroz try/catch.
 */
const KLJUC = "vrapce-kategorija";

function procitaj(): string | null {
  try {
    return window.localStorage.getItem(KLJUC);
  } catch {
    return null;
  }
}

function pretplata(promjena: () => void): () => void {
  window.addEventListener("storage", promjena);

  return () => window.removeEventListener("storage", promjena);
}

export function ZapamtiKategoriju({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      window.localStorage.setItem(KLJUC, slug);
    } catch {
      // Bez spremišta prečac se jednostavno ne nudi.
    }
  }, [slug]);

  return null;
}

export function TvojaKategorija({ kategorije }: { kategorije: Kategorija[] }) {
  // Server i prvo crtanje nemaju spremište, pa prečac stiže tek na klijentu.
  const slug = useSyncExternalStore(pretplata, procitaj, () => null);
  const kategorija = kategorije.find((k) => k.slug === slug) ?? null;

  return (
    <p className="tvoja" data-vidljivo={kategorija ? "" : undefined}>
      {kategorija && (
        <Link href={putanjaRasporeda(kategorija)} className="tvoja__veza" prefetch={false}>
          <span className="tvoja__lbl">Tvoja kategorija:</span> {kategorija.naziv}
          <span aria-hidden> →</span>
        </Link>
      )}
    </p>
  );
}
