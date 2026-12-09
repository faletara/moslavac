"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    /** Pokret je preuzeo stranicu; skripta iz layouta tada ne miče stilove. */
    pokretSpreman?: boolean;
  }
}

/**
 * Režiser pokreta za cijelu stranicu (prenesen iz `smjer/d/skripta.js`).
 * Serverske komponente označe elemente s `data-p`, a ovdje se svakom
 * postavi početno stanje i animacija:
 *
 * - `h-*`         heroj: VRAPČE izlazi iz maske, ploha i split-flap semafor
 * - `naslov`      naslov sekcije izlazi iz maske odozdo
 * - `gore`        dolazi odozdo i iz prozirnosti
 * - `naljepnica`  padne odozgo i zalijepi se
 * - `forma`       kvadratići forme redom
 * - `brojke`, `utakmice`, `redovi`, `vrpca`, `uzrasti`  djeca redom
 * - `pozadina`, `vijest`, `skola-foto`
 *
 * `data-broji` odbroji broj. Skripta iz layouta ubaci `#pokret-stil` (drži `data-p`
 * prozirnim) samo ako pokret nije smanjen; bez toga ova komponenta ne radi
 * ništa i sve stoji na mjestu. Skriva se samo prozirnošću, nikad
 * `visibility`, pa tipkovnica i čitač ekrana dolaze do svega i prije ulaska;
 * fokus odmah otkrije svoj element. Bez smooth scrolla.
 */
export default function Pokret() {
  useEffect(() => {
    const stil = document.getElementById("pokret-stil");

    if (!stil) return;

    let gotovo = false;
    let pocisti: (() => void) | undefined;

    // GSAP (~40 kB gzip) dolazi tek ovdje, poslije hidratacije, ne prije prvog crtanja.
    import("./rezija").then(({ pokreni }) => {
      // Skripta iz layouta je u međuvremenu (6 s) maknula stil: stranica stoji mirno.
      if (gotovo || !stil.isConnected) return;
      window.pokretSpreman = true;
      pocisti = pokreni(stil);
    });

    return () => {
      gotovo = true;
      pocisti?.();
    };
  }, []);

  return null;
}
