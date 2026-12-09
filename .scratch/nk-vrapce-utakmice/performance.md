# Performance stranice utakmice (ticket 16)

Grana `perf/nk-vrapce-utakmice`, spojena s vrhom `feat/nk-vrapce-utakmice` (bce8ace).

## Kako je mjereno

- Lokalni produkcijski build (`next build` + `next start`), Lighthouse 12.8.2, mobile, zadani
  (simulirani) throttling, Chromium headless shell 1208 (Google Chrome na ovom Macu ruši renderer).
- Stranice: `/utakmice/tresnjevka-vrapce-2026-11-28-114648775` (seniori, odigrana, 1:3) i
  `/utakmice/tresnjevka-vrapce-2027-03-13-115979767` (najava; seniori u proljeće još nemaju raspored).
- Uz score: `-GA` artefakti (trace + devtools log) i Lanternov graf simuliranog LCP-a, izvučen
  iz `lighthouse/core/computed/metrics/lantern-largest-contentful-paint.js`, s popisom svakog
  čvora (zahtjev ili CPU zadatak) i trenutkom kad završi.
- Napomena: računalo je tijekom mjerenja bilo pod opterećenjem drugih agenata (load do 60).
  Pojedinačna mjerenja s FCP > 1,4 s prate skokove opterećenja, pa se gleda medijan.

## Uzrok (izmjereno)

Promatrani LCP (stvarno crtanje) bio je jednak FCP-u, 70–200 ms. Simulirani LCP bio je 3,5–5,2 s
jer Lantern u graf LCP-a uzima **sve** čvorove koji završe prije promatranog prvog crtanja, osim
slika niskog prioriteta. Graf FCP-a uzima samo render-blocking resurse. Na produkcijskom buildu
prvo crtanje dolazi tek nakon što stigne i izvrši se gotovo sav JS. Zato je simulirani LCP
"čekao" redom:

1. **Uvodnu zavjesu** (`Uvod` + `#uvod-stil`). Pri prvom otvaranju u sesiji (a Lighthouse je
   uvijek nova sesija) zavjesa je stajala preko svake stranice, ne samo početne. LCP kandidat je
   bila zavjesa (`.zavjesa-uvod__plava`), a kad joj se makne tekstura, grb u zavjesi. GSAP ga
   uvodi tek poslije hidratacije i fontova, s render delay ≈ 4,5 s. To je bilo stanje s
   81–82 / LCP 4,8–5,1 s. Kad tekstura zavjese i heroja obje postoje, pobijedi ona koja se
   nacrta prva, pa su rezultati skakali između ~82 i ~90.
2. **JS u grafu**: ~350 kB gzip. Najveći komad bio je zajednički chunk layouta (106 kB): GSAP +
   ScrollTrigger (Pokret **i Zaglavlje** ga uvoze statički, zato prijašnji pokušaj "GSAP samo na
   početnoj" nije pomogao), UI SDK Drawer iz izbornika, sonner, radix.
3. **8 predučitanih pisama** (~180 kB, prioritet High). Lantern ih broji u LCP, ali ne u FCP.
   Najveće je Caveat Brush (52 + 18 kB), koje stranica utakmice uopće ne koristi.
4. **Grbovi heroja u punoj veličini**: HNS grb 43 kB i naš `grb-336.webp` 36 kB, prikazani na
   56 px. Zajednički `imageSizes: [256]` i `sizes="96px"` uz CSS `clamp(56px, 7.4vw, 104px)`.

Isprobano i odbačeno (izmjereno, bez pomaka): tekstura na pseudo-elementu (Chrome i njega
prijavljuje kao LCP elementa) i `experimental.inlineCss`.

## Popravak

| Promjena | Datoteke | Vidljivo korisniku |
|---|---|---|
| Zavjesa samo kad se otvori `/` (jednom po sesiji) | `app/layout.tsx` | Na stranicama utakmica nema zavjese pri prvom ulasku. Početna je ista |
| GSAP u zaseban chunk: `Pokret` → `import("./rezija")`, `Header` → `import("gsap")` | `components/pokret/*`, `components/layout/Header.tsx` | Ne. Animacije iste, kreću nakon hidratacije kao i prije |
| Drawer izbornika učitava se poslije hidratacije. Do tada isti gumb, a klik prije toga otvori izbornik čim stigne | `Header.tsx`, `MobileMenu.tsx`, `Crte.tsx` | Ne |
| `preload: false` za sva četiri pisma (`display: swap` ostaje) | `app/layout.tsx` | CLS 0,002–0,003 |
| `/api/images?w=` (samo širine iz next/image), `imageSizes: [64,128,256]`, točan `sizes` za grbove heroja, naš grb 128 px kad je dovoljan | `packages/hns/src/imageResponse.ts`, `lib/imageLoader.ts`, `next.config.ts`, `home/Crest.tsx`, `utakmica/Heroj.tsx` | Ne. Bez `w` ruta vraća iste bajtove kao prije, ostale aplikacije ne mijenjaju ponašanje |

Nakon popravka graf LCP-a sadrži dokument, CSS, ~240 kB framework JS-a i dva grba od 10 i 16 kB.

## Brojke (Lighthouse mobile Performance, medijan)

| Stanje | Odigrana (seniori) | Najava |
|---|---|---|
| Prije, 7137014 (3 runa) | 87 (LCP 4,07 s) | 90 (LCP 3,47 s) |
| Prije, isto uz zavjesu kao LCP (stanje iz tiketa) | 81–82 (LCP 4,9–5,0 s) | 80 (LCP 5,1 s) |
| Prije, vrh grane bce8ace (3 runa) | 92 (LCP 3,33 s) | 72 (LCP 5,22 s) |
| **Poslije, spojeno s bce8ace (5 runova)** | **98** (LCP 2,34 s) | **95** (LCP 2,88 s) |

Pojedinačni runovi poslije spajanja: odigrana 98, 98, 98, 97, 92; najava 94, 96, 95, 73, 95.
Run 73 ima FCP 3,2 s i TBT 129 ms, tj. skok opterećenja računala, ne stranicu.

FCP 1,2 s, TBT < 20 ms, CLS ≤ 0,003. SEO revizija pada samo na `Content-Signal` retcima u
robots.txt (namjerno).

## Provjereno u pregledniku

- Početna, nova sesija: zavjesa broji 1900 → 1938, podigne se, `vrapce-uvod` u sessionStorage,
  heroj (slova, ploha, semafor) uđe. Nakon stranice utakmice prvi ulazak na početnu i dalje
  pokaže zavjesu.
- Zaglavlje se skriva pri skrolu dolje i vraća gore. Izbornik se otvara.
- Grbovi heroja na mobitelu: `?w=128` i `/grb-128.webp`.

## Što ostaje

- Margina na najavi je mala (95). Ostatak grafa je zajednički JS (Next/React ~150 kB, layout
  ~26 kB, `Providers` iz app-shella sa sonner i radix tooltipom). Daljnji rez znači dirati
  `packages/app-shell` za sve klubove.
- Test `suspensionGate > prekidač je ugašen u repozitoriju` pada i na grani prije ovog rada
  (prekidač je upaljen u repozitoriju). Nije vezano uz ovaj ticket.
