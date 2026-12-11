// Uvod početne (kamera se povuče s fotke igrališta), magnet na gumbima i žig u traci podstranica. Ostalo vozi skrol 1:1 u pokret.css.

import { type Ciscenje, preklop } from "./ulazi";

const EXPO = "cubic-bezier(0.19, 1, 0.22, 1)";
const KAMERA = "cubic-bezier(0.76, 0, 0.24, 1)";


const svi = (sel: string, unutar: ParentNode = document) => Array.from(unutar.querySelectorAll<HTMLElement>(sel));
const anim = (el: Element, kf: Keyframe[], o: KeyframeAnimationOptions) => el.animate(kf, { fill: "backwards", ...o });

export function uvodPocetne(): Ciscenje {
  const ciscenja: Ciscenje[] = [];
  const scena = document.querySelector<HTMLElement>(".uvod__scena");
  const zaglavlje = document.querySelector<HTMLElement>(".zaglavlje");
  const ploha = document.querySelector<HTMLElement>(".ploha");

  let T0 = 300;
  if (scena) {
    // kamera se povuče s igrališta: fotka i trava istim pokretom (inače se razmaknu), pa riječ izraste iz trave
    const kamera: Keyframe[] = [{ scale: "1.25", opacity: 0, filter: "brightness(.75)" }, { scale: "1", opacity: 1, filter: "brightness(1)" }];
    const o = { duration: 1600, easing: KAMERA, fill: "backwards" } as const;
    const a = scena.animate(kamera, { ...o, pseudoElement: "::before" });
    ciscenja.push(() => a.cancel());
    svi(".uvod__prednji, .uvod__sjena", scena).forEach((el) => {
      const x = el.animate(kamera, o);
      ciscenja.push(() => x.cancel());
    });
    T0 = 700;
    const rijec = scena.querySelector(".uvod__rijec");
    if (rijec) {
      const x = anim(rijec, [{ transform: "translateY(75%)" }, { transform: "none" }], { duration: 1400, delay: T0, easing: EXPO });
      ciscenja.push(() => x.cancel());
    }
  }

  if (zaglavlje) {
    const a = anim(zaglavlje, [{ opacity: 0, transform: "translateY(-16px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: T0 + 200, easing: EXPO });
    ciscenja.push(() => a.cancel());
  }

  if (ploha) {
    const a = anim(ploha, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: T0, easing: "linear" });
    ciscenja.push(() => a.cancel());
    svi(".meta, .ploha__zadnja", ploha).forEach((m) => {
      const x = anim(m, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: T0 + 100, easing: EXPO });
      ciscenja.push(() => x.cancel());
    });
    svi(".plocica__z", ploha).forEach((z, i) => ciscenja.push(preklop(z, T0 + 150 + i * 160)));
    for (const [sel, x] of [[".semafor__tim--d", -60], [".semafor__tim--g", 60]] as const) {
      svi(sel, ploha).forEach((el) => {
        const y = anim(el, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], { duration: 1000, delay: T0 + 300, easing: EXPO });
        ciscenja.push(() => y.cancel());
      });
    }
    svi(".gumb, .najava, .mala", ploha).forEach((el, i) => {
      const y = anim(el, [{ opacity: 0, transform: "translateY(16px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: T0 + 600 + i * 80, easing: EXPO });
      ciscenja.push(() => y.cancel());
    });
  }

  return () => ciscenja.forEach((c) => c());
}

/**
 * Magnet: gumbi se nagnu prema mišu. WAAPI umjesto style atributa, jer React
 * lijeno hidrira dijelove stranice i usporedio bi atribute.
 */
export function magnet(): Ciscenje {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const SEL = ".gumb, .vrpca__sve, .ut__detalji, .vrpca__strelica";
  const aktivni = new Map<HTMLElement, Animation>();
  const pomakni = (el: HTMLElement, x: number, y: number, trajanje: number, easing: string) => {
    const a = el.animate([{ translate: `${x}px ${y}px` }], { duration: trajanje, easing, fill: "forwards", composite: "replace" });
    aktivni.set(el, a);
  };
  const mic = (e: PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(SEL);
    for (const [staro] of aktivni) if (staro !== el) { pomakni(staro, 0, 0, 600, "cubic-bezier(0.34, 1.56, 0.64, 1)"); aktivni.delete(staro); }
    if (!el) return;
    const r = el.getBoundingClientRect();
    const snaga = 0.32;
    const x = (e.clientX - (r.left + r.width / 2)) * snaga;
    const y = (e.clientY - (r.top + r.height / 2)) * snaga;
    pomakni(el, x, y, 260, "cubic-bezier(0.23, 1, 0.32, 1)");
  };
  document.addEventListener("pointermove", mic, { passive: true });
  return () => {
    document.removeEventListener("pointermove", mic);
    aktivni.forEach((a) => a.cancel());
  };
}

/** Podstranice: vodeni žig u plavoj traci na vrhu se smiri iz krupnog plana dok stranica dolazi. */
export function trakaPodstranice(): Ciscenje {
  const traka = document.querySelector<HTMLElement>(".rvrh, .dvoboj, .nov-heroj, .natj-heroj");
  if (!traka) return () => {};
  const a = traka.animate([{ scale: "1.35", opacity: 0 }, { scale: "1" }], { duration: 1600, easing: EXPO, pseudoElement: "::before", fill: "backwards" });
  const b = traka.animate([{ scale: "1.35", opacity: 0 }, { scale: "1" }], { duration: 1600, easing: EXPO, pseudoElement: "::after", fill: "backwards" });
  return () => {
    a.cancel();
    b.cancel();
  };
}
