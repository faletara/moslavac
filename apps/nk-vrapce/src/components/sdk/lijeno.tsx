"use client";

import { lazy, Suspense, type ComponentType } from "react";

/** Propovi dijela UI SDK-a; `DioSdk` ih ne čita, samo prosljeđuje. */
type PropoviDijela = Readonly<Record<never, never>>;

/**
 * Lijeno hidrirani dijelovi UI SDK-a. Svaki modul `@ui-sdk/react` vuče cijeli
 * renderer iz `@ui-sdk/core` (oko 45 kB gzip). U glavnom paketu bi odgodio
 * hidraciju, a s njom i pokret heroja (LCP).
 *
 * Server crta pravi UI SDK (isti HTML, ARIA i svi paneli). U pregledniku je
 * svaki dio u svojoj `Suspense` granici: React hidrira ostatak stranice, a
 * ove granice tek kad stigne UI SDK, koji se počne učitavati nakon `load` i
 * kad je preglednik slobodan. Do tada server HTML stoji kakav jest, a
 * poveznice u njemu rade. Promjene stanja koje stignu u dehidriranu granicu
 * moraju biti tranzicije (`startTransition`, `useDeferredValue`), inače bi
 * React granicu prebacio na crtanje na klijentu i na trenutak je ispraznio.
 *
 * `PredUcitaj` u layoutu učita module unaprijed, pa se nakon prve stranice
 * dijelovi crtaju izravno, bez čekanja, i pri navigaciji na klijentu.
 */
let slobodno: Promise<void> | undefined;

let pozuri: (() => void) | undefined;

/**
 * Obećanje koje se ispuni nakon `load`, kad je preglednik slobodan, ili
 * odmah na prvi dodir, tipku ili fokus, da prvi klik ne čeka besposlen.
 */
function kadJeSlobodno(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();

  return (slobodno ??= new Promise((gotovo) => {
    const dogadaji = ["pointerdown", "keydown", "focusin"] as const;

    const kreni = () => {
      for (const d of dogadaji) document.removeEventListener(d, kreni, true);
      gotovo();
    };

    const kadMiruje = () =>
      "requestIdleCallback" in window ? requestIdleCallback(kreni, { timeout: 2000 }) : setTimeout(kreni, 1);

    pozuri = kreni;

    for (const d of dogadaji) document.addEventListener(d, kreni, true);

    if (document.readyState === "complete") kadMiruje();
    else window.addEventListener("load", kadMiruje, { once: true });
  }));
}

/** Učitaj UI SDK odmah, bez čekanja da preglednik bude slobodan (npr. tab iz hasha). */
export function pozuriSdk() {
  void kadJeSlobodno();
  pozuri?.();
}

export function modulSdk<M>(ucitaj: () => Promise<M>) {
  let modul: M | undefined;
  let obecanje: Promise<M> | undefined;

  const predUcitaj = () =>
    (obecanje ??= kadJeSlobodno()
      .then(ucitaj)
      .then((m) => (modul = m)));

  function dio<K extends keyof M>(ime: K): M[K] {
    // SAFETY: `ime` je izvoz modula koji je komponenta UI SDK-a (pozivatelji
    // u `sdk/*.ts` navode samo dijelove), pa se može crtati s propovima koje
    // `DioSdk` samo prosljeđuje.
    const komponenta = (m: M) => m[ime] as ComponentType<PropoviDijela>;
    const Lijeni = lazy(() => predUcitaj().then((m) => ({ default: komponenta(m) })));

    function DioSdk(props: PropoviDijela) {
      const Gotov = modul && komponenta(modul);

      return <Suspense>{Gotov ? <Gotov {...props} /> : <Lijeni {...props} />}</Suspense>;
    }

    // SAFETY: `DioSdk` prosljeđuje sve propove dijelu `ime` nepromijenjene,
    // pa ima njegov potpis.
    return DioSdk as M[K];
  }

  return { dio, predUcitaj };
}
