"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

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
  useGSAP((_, contextSafe) => {
    const stil = document.getElementById("pokret-stil");

    if (!stil || !contextSafe) return;

    window.pokretSpreman = true;

    let gotovo = false;
    // Ono što gsap.context ne vraća sam: ticker, IntersectionObserver, matchMedia.
    const pocisti: (() => void)[] = [];
    const fontovi = Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);

    fontovi.then(
      contextSafe(() => {
        if (gotovo) return;
        /*
         * Stil se makne prije postavljanja, u istom zadatku (nema crtanja između):
         * `gsap.from` animira prema trenutnoj vrijednosti, a dok stil stoji, ona je 0.
         */
        stil.remove();
        pocisti.push(...postavi());
        window.addEventListener("load", osvjezi);
      }),
    );

    document.addEventListener("focusin", otkrijFokus);

    return () => {
      gotovo = true;
      document.removeEventListener("focusin", otkrijFokus);
      window.removeEventListener("load", osvjezi);
      pocisti.forEach((fn) => fn());
      document.documentElement.style.overflow = "";
    };
  });

  return null;
}

const osvjezi = () => ScrollTrigger.refresh();

function svi<T extends HTMLElement = HTMLElement>(selektor: string, unutar: ParentNode = document) {
  return Array.from(unutar.querySelectorAll<T>(selektor));
}

/** Fokus u još neotkrivenom dijelu: preskoči ulazak da fokus nije na nevidljivom. */
function otkrijFokus(event: FocusEvent) {
  for (let el = event.target as HTMLElement | null; el; el = el.parentElement) {
    if (el.style.opacity === "0") gsap.set(el, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0 });
  }
}

const ulazak = (trigger: Element | string, start = "top 86%") => ({
  trigger,
  start,
  once: true,
});

/**
 * Elementi s CSS hover transformom (nakošenje na hover): CSS tranzicija ne
 * smije ometati GSAP, pa je ugasimo dok ulazak traje i vratimo nakon njega.
 */
function ulaz(ciljevi: gsap.TweenTarget, od: gsap.TweenVars, vars: gsap.TweenVars) {
  const els = gsap.utils.toArray<HTMLElement>(ciljevi);

  if (els.length === 0) return;

  els.forEach((e) => (e.style.transition = "none"));
  gsap.from(els, {
    ...od,
    ...vars,
    onComplete: () => {
      gsap.set(els, { clearProps: "transform,opacity" });
      els.forEach((e) => (e.style.transition = ""));
    },
  });
}

/** Postavi sve ulaske; vraća čišćenja koja gsap.context ne pokriva. */
function postavi(): (() => void)[] {
  heroj();
  brojaci();
  naslovi();
  sekcije();

  return [prekretnice()];
}

/** Uvodna zavjesa (jednom po sesiji) pa prvi ekran: VRAPČE, ploha, semafor koji se prelista do rezultata. */
function heroj() {
  const glavna = gsap.timeline({ defaults: { ease: "power4.out" } });
  const pocetak = zavjesa(glavna);
  const slova = document.querySelector("[data-p='h-slova']");

  if (slova) {
    glavna.fromTo(
      slova,
      { clipPath: "inset(100% -5% -30% -5%)", yPercent: 14, opacity: 1 },
      { clipPath: "inset(-30% -5% -30% -5%)", yPercent: 0, duration: 1.15, clearProps: "clipPath" },
      pocetak,
    );
    // Fotka unutar slova klizi sporije od skrola.
    gsap.to(slova, {
      backgroundPosition: "50% 92%",
      ease: "none",
      scrollTrigger: { trigger: ".uvod", start: "top top", end: "bottom top", scrub: true },
    });
  }

  const ploha = document.querySelector("[data-p='h-ploha']");

  if (ploha) {
    glavna
      .fromTo(ploha, { yPercent: 18, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "power3.out", clearProps: "transform" }, pocetak + 0.35)
      .from(svi(".plocica", ploha), { yPercent: 14, opacity: 0, duration: 0.6, stagger: 0.12, ease: "power3.out" }, pocetak + 0.55)
      .from(svi(".semafor__dv i", ploha), { scale: 0, duration: 0.3, stagger: 0.08, ease: "back.out(3)" }, pocetak + 0.8)
      .from(svi(".semafor__tim", ploha), { opacity: 0, x: (i: number) => (i ? 28 : -28), duration: 0.6, ease: "power3.out" }, pocetak + 0.7)
      .from(svi(".ploha__zadnja, .ploha__akcija, .ploha__dno", ploha), { opacity: 0, y: 12, duration: 0.5, stagger: 0.1, ease: "power3.out" }, pocetak + 0.75);

    // Split-flap: svaka pločica se prelista od nule do rezultata.
    svi(".plocica__z", ploha).forEach((z, zi) => {
      const cilj = Number(z.dataset.znam);

      if (!Number.isFinite(cilj) || cilj === 0) return;

      z.textContent = "0";
      const tl = gsap.timeline();

      for (let k = 1; k <= cilj; k++) {
        tl.to(z, { rotateX: -90, duration: 0.09, ease: "power1.in" })
          .call(() => {
            z.textContent = String(k);
          })
          .fromTo(z, { rotateX: 90 }, { rotateX: 0, duration: 0.12, ease: "power2.out" });
      }

      glavna.add(tl, pocetak + 0.75 + zi * 0.3);
    });
  }
}

/** Pri prvom otvaranju u sesiji plava zavjesa s grbom odbroji do 1938. i podigne se, za njom zlatna. */
function zavjesa(glavna: gsap.core.Timeline): number {
  const uvod = document.querySelector<HTMLElement>(".zavjesa-uvod");
  const uvodStil = document.getElementById("uvod-stil");

  if (!uvod || !uvodStil) return 0;

  const html = document.documentElement;
  const godina = uvod.querySelector<HTMLElement>("[data-uvod='godina']");
  const brojac = { v: 1900 };
  const grb = uvod.querySelector("[data-uvod='grb']");
  const natpis = uvod.querySelector("[data-uvod='natpis']");

  html.style.overflow = "hidden";
  glavna
    .fromTo(grb, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: "expo.out" })
    .fromTo(natpis, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: "expo.out" }, 0.15)
    .to(
      brojac,
      {
        v: 1938,
        duration: 1,
        ease: "power2.inOut",
        onUpdate: () => {
          if (godina) godina.textContent = String(Math.round(brojac.v));
        },
      },
      0.2,
    )
    .to([grb, natpis], { yPercent: -40, opacity: 0, duration: 0.5, ease: "power2.in" }, 1.3)
    .to(uvod.querySelector("[data-uvod='plava']"), { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, 1.45)
    .to(uvod.querySelector("[data-uvod='zuta']"), { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, 1.6)
    .add(() => {
      uvodStil.remove();
      html.style.overflow = "";

      try {
        sessionStorage.setItem("vrapce-uvod", "1");
      } catch {}
    });

  return 1.75;
}

function brojaci() {
  for (const el of svi("[data-broji]")) {
    const cilj = Number(el.dataset.broji);

    if (!cilj) continue;

    const o = { v: 0 };

    el.textContent = "0";
    gsap.to(o, {
      v: cilj,
      duration: cilj > 10 ? 1.6 : 1,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = String(Math.round(o.v));
      },
      scrollTrigger: ulazak(el, "top 88%"),
    });
  }
}

function naslovi() {
  for (const h of svi("[data-p='naslov']")) {
    gsap.fromTo(
      h,
      { clipPath: "inset(-30% -5% 100% -5%)", y: 60, opacity: 1 },
      {
        clipPath: "inset(-30% -5% -30% -5%)",
        y: 0,
        duration: 1,
        ease: "power4.out",
        clearProps: "clipPath",
        scrollTrigger: ulazak(h, "top 88%"),
      },
    );
  }

  for (const el of svi("[data-p='gore']")) {
    gsap.from(el, { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: ulazak(el) });
  }

  for (const n of svi("[data-p='naljepnica']")) {
    gsap.from(n, {
      y: -70,
      scale: 1.5,
      rotation: "+=22",
      opacity: 0,
      duration: 0.7,
      ease: "back.out(2)",
      scrollTrigger: ulazak(n, "top 85%"),
    });
  }
}

/** Djeca kontejnera `data-p` ulaze redom, kad kontejner uđe u ekran. */
function djeca(ime: string, od: gsap.TweenVars, vars: gsap.TweenVars, start = "top 85%", hover = false) {
  for (const el of svi(`[data-p='${ime}']`)) {
    gsap.set(el, { opacity: 1 });

    const ciljevi = Array.from(el.children);
    const scrollTrigger = ulazak(el, start);

    if (hover) ulaz(ciljevi, od, { ...vars, scrollTrigger });
    else gsap.from(ciljevi, { ...od, ...vars, scrollTrigger });
  }
}

function sekcije() {
  djeca("brojke", { y: 24, opacity: 0 }, { stagger: 0.07, duration: 0.6, ease: "power3.out" }, "top 85%");
  djeca("forma", { y: 10, opacity: 0 }, { stagger: 0.03, duration: 0.4, ease: "power3.out" }, "top 90%", true);
  djeca("utakmice", { x: -30, opacity: 0 }, { stagger: 0.07, duration: 0.6, ease: "power3.out" }, "top 82%");
  djeca("redovi", { y: 14, opacity: 0 }, { stagger: 0.025, duration: 0.45, ease: "power2.out" }, "top 80%");

  const mi = document.querySelector("[data-p='redovi'] tr.mi");

  if (mi) {
    gsap.from(mi, { backgroundColor: "rgba(246,206,31,0)", duration: 0.9, delay: 0.5, scrollTrigger: ulazak(mi, "top 80%") });
  }

  djeca("vrpca", { y: 50, opacity: 0 }, { stagger: 0.04, duration: 0.6, ease: "power3.out" }, "top 82%", true);

  for (const p of svi("[data-p='pozadina']")) {
    gsap.set(p, { opacity: 1 });
    gsap.to(p, { xPercent: -14, ease: "none", scrollTrigger: { trigger: p.closest("section") ?? p, start: "top bottom", end: "bottom top", scrub: true } });
  }

  svi("[data-p='vijest']").forEach((v, i) => {
    gsap.from(v, { y: 50, opacity: 0, duration: 0.8, ease: "power3.out", delay: (i % 4) * 0.06, scrollTrigger: ulazak(v, "top 90%") });
  });

  djeca("uzrasti", { x: -24, opacity: 0 }, { stagger: 0.05, duration: 0.6, ease: "power3.out" }, "top 88%", true);

  for (const f of svi("[data-p='skola-foto']")) {
    gsap.from(f, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: ulazak(f, "top 85%") });
  }

  const dodi = document.querySelector(".dodi__slika img");

  if (dodi) {
    gsap.fromTo(dodi, { yPercent: -10 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".dodi", start: "top bottom", end: "bottom top", scrub: true } });
  }
}

/** Godine u povijesti (Povijest, za stranicu "O klubu"): isprazne se i napune kad prekretnica uđe u ekran. */
function prekretnice(): () => void {
  const promatrac = new IntersectionObserver(
    (unosi) => {
      for (const u of unosi) {
        if (!u.isIntersecting) continue;
        delete (u.target as HTMLElement).dataset.puni;
        promatrac.unobserve(u.target);
      }
    },
    { rootMargin: "0px 0px -30% 0px" },
  );

  for (const p of svi(".prekretnica")) {
    p.dataset.puni = "ceka";
    promatrac.observe(p);
  }

  return () => {
    promatrac.disconnect();
    for (const p of svi(".prekretnica")) delete p.dataset.puni;
  };
}
