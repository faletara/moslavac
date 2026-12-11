// Ulazi elemenata jednom, kad dođu u ekran (svaka stranica): riječi iz maske, preklopi pločica kao na semaforu.

const EXPO = "cubic-bezier(0.19, 1, 0.22, 1)";
const QUINT = "cubic-bezier(0.23, 1, 0.32, 1)";

export type Ciscenje = () => void;

const svi = <T extends Element = HTMLElement>(sel: string, unutar: ParentNode = document) =>
  Array.from(unutar.querySelectorAll<T & HTMLElement>(sel));

const anim = (el: Element, kf: Keyframe[], o: KeyframeAnimationOptions) =>
  el.animate(kf, { fill: "backwards", ...o });

/* ---------- alati ---------- */

/** Riječi u maske: <span.p-w><span.p-wi>riječ</span></span>. Vraća funkciju koja vrati original. */
function razdvojiRijeci(el: HTMLElement): { rijeci: HTMLElement[]; vrati: Ciscenje } {
  const original = Array.from(el.childNodes).map((n) => n.cloneNode(true));
  const rijeci: HTMLElement[] = [];
  const obradi = (cvor: Node) => {
    for (const dijete of Array.from(cvor.childNodes)) {
      if (dijete.nodeType === Node.TEXT_NODE) {
        const dijelovi = (dijete.textContent ?? "").split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const d of dijelovi) {
          if (!d) continue;
          if (/^\s+$/.test(d)) {
            frag.append(d);
            continue;
          }
          const w = document.createElement("p-w");
          const wi = document.createElement("p-wi");
          wi.textContent = d;
          w.append(wi);
          frag.append(w);
          rijeci.push(wi);
        }
        dijete.replaceWith(frag);
      } else if (dijete instanceof HTMLElement && !dijete.classList.contains("sr")) {
        obradi(dijete);
      }
    }
  };
  obradi(el);
  return { rijeci, vrati: () => el.replaceChildren(...original) };
}

/** Pločica: jedan čisti preklop iz praznog na pravu vrijednost. Tekst se ne mijenja, layout stoji. */
export function preklop(el: HTMLElement, kasnjenje = 0): Ciscenje {
  const a = anim(
    el,
    [
      { transform: "perspective(500px) rotateX(-90deg)", opacity: 0, filter: "brightness(1.8)" },
      { transform: "perspective(500px) rotateX(0deg)", opacity: 1, filter: "brightness(1)" },
    ],
    { duration: 560, delay: kasnjenje, easing: "cubic-bezier(0.34, 1.25, 0.64, 1)" },
  );
  return () => a.cancel();
}

const blago = (el: HTMLElement, kasnjenje = 0, y = 10): Ciscenje => {
  const a = anim(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], { duration: 800, delay: kasnjenje, easing: EXPO });
  return () => a.cancel();
};

/** Riječi izlaze iz maske; istaknuta riječ dobije žutu crtu koja se iscrta. */
function naslov(el: HTMLElement, kasnjenje = 0): Ciscenje {
  const { rijeci, vrati } = razdvojiRijeci(el);
  const animacije = rijeci.map((w, i) =>
    anim(w, [{ transform: "translateY(105%) rotate(4deg)" }, { transform: "none" }], {
      duration: 900,
      delay: kasnjenje + i * 70,
      easing: EXPO,
    }),
  );
  const crte = svi(".crtkano", el).map((em) =>
    em.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
      duration: 700,
      delay: kasnjenje + rijeci.length * 70 + 250,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
      fill: "backwards",
      pseudoElement: "::after",
    }),
  );
  return () => {
    [...animacije, ...crte].forEach((a) => a.cancel());
    vrati();
  };
}

/* ---------- ulazi kad sekcija dođe u ekran (svaka stranica) ---------- */

type Ulaz = { sel: string; igraj: (el: HTMLElement, i: number, grupa: HTMLElement[]) => Ciscenje | void };

const rise = (y = 28, trajanje = 900): Ulaz["igraj"] => (el, i) => {
  const a = anim(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], { duration: trajanje, delay: i * 70, easing: EXPO });
  return () => a.cancel();
};

const ULAZI: Ulaz[] = [
  { sel: ".kdr-grupa__naslov, .jos h2, .natj-heroj__naslov, .nov-heroj__naslov, .rvrh__naslov, .clanak-heroj__naslov, .prf-ime__ime, .prf-ime__prezime", igraj: (el, i) => naslov(el, i * 90) },
  { sel: ".natj-heroj__sezona, .clanak-heroj__datum, .mrvice, .tribina__naslov + *, .povijest__uvod, .dodi__oznaka", igraj: (el) => blago(el, 150) },
  { sel: ".mjesto__broj span, .prf-brojka__v, .kdr-heroj__broj b", igraj: (el, i) => preklop(el, i * 110) },
  { sel: ".forma__k", igraj: (el, i) => { const a = anim(el, [{ transform: "perspective(300px) rotateX(-90deg)", filter: "brightness(1.8)" }, { transform: "none", filter: "brightness(1)" }], { duration: 420, delay: i * 45, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }); return () => a.cancel(); } },
  { sel: ".sezona tbody tr, .ljestvica tbody tr", igraj: (el, i) => { const a = anim(el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: Math.min(i, 16) * 28, easing: QUINT }); const b = el.classList.contains("mi") ? anim(el, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 900, delay: 300 + Math.min(i, 16) * 28, easing: EXPO }) : undefined; return () => { a.cancel(); b?.cancel(); }; } },
  {
    sel: ".utakmice .ut, .slj__niz > li, .red",
    igraj: (el, i) => {
      const a = anim(el, [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: i * 80, easing: EXPO });
      const c = [a as Animation | Ciscenje];
      svi(".ut__rez", el).forEach((s) => { const b = anim(s, [{ transform: "perspective(300px) rotateX(-90deg)" }, { transform: "none" }], { duration: 500, delay: 300 + i * 80, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }); c.push(b); });
      return () => c.forEach((x) => (typeof x === "function" ? x() : x.cancel()));
    },
  },
  { sel: ".uzrasti > *", igraj: rise(16, 700) },
  { sel: ".prekretnica", igraj: rise(32) },
  { sel: ".st-traka span", igraj: (el, i) => { const a = anim(el, [{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 1100, delay: 200 + i * 60, easing: EXPO }); return () => a.cancel(); } },
  { sel: ".prf-okvir", igraj: (el) => { const a = anim(el, [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 1100, delay: 150, easing: EXPO }); const img = el.querySelector("img"); const b = img ? anim(img, [{ transform: "scale(1.2)" }, { transform: "none" }], { duration: 1500, delay: 150, easing: EXPO }) : undefined; return () => { a.cancel(); b?.cancel(); }; } },
  { sel: ".dvoboj__tim--d, .natj-heroj__glavno > :not(h1)", igraj: (el, i) => { const a = anim(el, [{ opacity: 0, transform: "translateX(-28px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 200 + i * 80, easing: EXPO }); return () => a.cancel(); } },
  { sel: ".dvoboj__tim--g", igraj: (el) => { const a = anim(el, [{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 200, easing: EXPO }); return () => a.cancel(); } },
  { sel: ".dvoboj__meta, .dvoboj__vrh, .clanak-heroj__put, .prf-heroj__uloga", igraj: (el) => blago(el, 250) },
  { sel: ".prf-brojka", igraj: rise(20, 800) },
  { sel: ".dvoboj .plocica__z, .clanak-heroj .plocica__z, .natj-polozaj .plocica__z", igraj: (el, i) => preklop(el, 200 + i * 140) },
];

/** Elementi koje vozi CSS skrol (pokret.css) nisu ovdje. */
export function skrolUlazi(): Ciscenje {
  const ciscenja: Ciscenje[] = [];
  const cekaju = new Map<HTMLElement, { ulaz: Ulaz; i: number; grupa: HTMLElement[] }>();
  // skrivanje kroz WAAPI, ne kroz style: React lijeno hidrira UI SDK dijelove i usporedio bi atribute
  const drzi = new Map<HTMLElement, Animation>();
  const pokreni = (el: HTMLElement) => {
    const zapis = cekaju.get(el);
    if (!zapis) return;
    cekaju.delete(el);
    drzi.get(el)?.cancel();
    drzi.delete(el);
    const c = zapis.ulaz.igraj(el, zapis.i, zapis.grupa);
    if (c) ciscenja.push(c);
  };
  const promatrac = new IntersectionObserver(
    (unosi) => {
      // elementi koji uđu zajedno dijele brojač za kaskadu
      const ulaze = unosi.filter((u) => u.isIntersecting).map((u) => u.target as HTMLElement);
      const poGrupi = new Map<Ulaz, HTMLElement[]>();
      for (const el of ulaze) {
        const z = cekaju.get(el);
        if (!z) continue;
        promatrac.unobserve(el);
        poGrupi.set(z.ulaz, [...(poGrupi.get(z.ulaz) ?? []), el]);
      }
      for (const [ulaz, els] of poGrupi) els.forEach((el, i) => { const z = cekaju.get(el)!; z.i = i; z.grupa = els; void ulaz; pokreni(el); });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );

  for (const ulaz of ULAZI) {
    const grupa = svi(ulaz.sel).filter((el) => !el.closest(".uvod"));
    grupa.forEach((el, i) => {
      cekaju.set(el, { ulaz, i, grupa });
      drzi.set(el, el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1e9 }));
      promatrac.observe(el);
    });
  }
  // fokus tipkovnicom nikad ne smije sletjeti na nevidljiv element
  const fokus = (e: FocusEvent) => {
    for (let el = e.target as HTMLElement | null; el; el = el.parentElement) if (cekaju.has(el)) pokreni(el);
  };
  document.addEventListener("focusin", fokus);
  ciscenja.push(() => {
    document.removeEventListener("focusin", fokus);
    promatrac.disconnect();
    drzi.forEach((a) => a.cancel());
  });
  return () => ciscenja.forEach((c) => c());
}
