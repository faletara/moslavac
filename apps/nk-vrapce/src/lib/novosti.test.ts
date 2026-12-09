import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import type { News } from "@/types/news";
import {
  breadcrumbListe,
  breadcrumbNovosti,
  josNovosti,
  newsArticleJsonLd,
  utakmicaClanka,
  odlukaSlugaNovosti,
  odlukaStranice,
  putanjaNovosti,
  putanjaStranice,
  stavkePaginacije,
} from "./novosti";

function novost(id: number, polja: Partial<News> = {}): News {
  return {
    id,
    slug: `novost-${id}`,
    title: `Novost ${id}`,
    content: "<p>Tekst</p>",
    excerpt: null,
    date: "2026-11-05T10:00:00.000Z",
    updatedAt: "2026-11-05T10:00:00.000Z",
    thumbnailPath: null,
    imagePaths: [],
    tenantId: "nk-vrapce",
    sourceMatchId: null,
    ...polja,
  };
}

describe("putanjaNovosti", () => {
  it("koristi slug iz CMS-a", () => {
    expect(putanjaNovosti(novost(43, { slug: "pioniri-dvaput-slavili-kod-ponikvi" }))).toBe(
      "/novosti/pioniri-dvaput-slavili-kod-ponikvi",
    );
  });

  it("bez sluga gradi slug iz naslova i ida", () => {
    expect(putanjaNovosti(novost(12, { slug: null, title: "Seniori otvorili pripreme!" }))).toBe(
      "/novosti/seniori-otvorili-pripreme-12",
    );
  });

  it("bez sluga i bez slova u naslovu ostaje samo id", () => {
    expect(putanjaNovosti(novost(7, { slug: null, title: "!!!" }))).toBe("/novosti/novost-7");
  });
});

describe("odlukaSlugaNovosti", () => {
  it("kanonski slug se prikazuje", () => {
    expect(odlukaSlugaNovosti("novost-43", novost(43))).toEqual({ vrsta: "prikazi" });
  });

  it("stari link s početne (/novosti/<id>) preusmjerava na kanonski slug", () => {
    expect(odlukaSlugaNovosti("43", novost(43, { slug: "pioniri-dvaput-slavili-kod-ponikvi" }))).toEqual({
      vrsta: "preusmjeri",
      putanja: "/novosti/pioniri-dvaput-slavili-kod-ponikvi",
    });
  });

  it("novost bez sluga prikazuje se na slugu iz naslova, a id preusmjerava na njega", () => {
    const n = novost(12, { slug: null, title: "Seniori otvorili pripreme" });

    expect(odlukaSlugaNovosti("seniori-otvorili-pripreme-12", n)).toEqual({ vrsta: "prikazi" });
    expect(odlukaSlugaNovosti("12", n)).toEqual({
      vrsta: "preusmjeri",
      putanja: "/novosti/seniori-otvorili-pripreme-12",
    });
  });

  it("nepostojeća novost je 404", () => {
    expect(odlukaSlugaNovosti("nema-je", null)).toEqual({ vrsta: "nema" });
  });
});

describe("putanjaStranice", () => {
  it("prva stranica je sam popis, ostale su pod /novosti/stranica/<n>", () => {
    expect(putanjaStranice(1)).toBe("/novosti");
    expect(putanjaStranice(2)).toBe("/novosti/stranica/2");
  });
});

describe("odlukaStranice", () => {
  it("broj stranice iz adrese", () => {
    expect(odlukaStranice("2", 3)).toEqual({ vrsta: "prikazi", broj: 2 });
    expect(odlukaStranice("3", 3)).toEqual({ vrsta: "prikazi", broj: 3 });
  });

  it("stranica 1 preusmjerava na /novosti", () => {
    expect(odlukaStranice("1", 3)).toEqual({ vrsta: "preusmjeri", putanja: "/novosti" });
  });

  it("nekanonski broj, nula, tekst i stranica iza zadnje su 404", () => {
    for (const n of ["02", "0", "-1", "dva", "2.5", "4"]) {
      expect(odlukaStranice(n, 3)).toEqual({ vrsta: "nema" });
    }
  });
});

describe("stavkePaginacije", () => {
  it("do sedam stranica prikazuje sve", () => {
    expect(stavkePaginacije(1, 1)).toEqual([1]);
    expect(stavkePaginacije(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(stavkePaginacije(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("dalje prvu, zadnju i susjede trenutne, a rupe skraćuje", () => {
    expect(stavkePaginacije(1, 10)).toEqual([1, 2, "…", 10]);
    expect(stavkePaginacije(5, 10)).toEqual([1, "…", 4, 5, 6, "…", 10]);
    expect(stavkePaginacije(10, 10)).toEqual([1, "…", 9, 10]);
  });

  it("rupu od jedne stranice ne skraćuje, nego pokaže tu stranicu", () => {
    expect(stavkePaginacije(4, 10)).toEqual([1, 2, 3, 4, 5, "…", 10]);
  });
});

describe("josNovosti", () => {
  const sve = [novost(6), novost(5), novost(4), novost(3), novost(2)];

  it("tri najnovije, bez novosti koja se čita", () => {
    expect(josNovosti(sve, novost(5)).map((n) => n.id)).toEqual([6, 4, 3]);
    expect(josNovosti(sve, novost(1)).map((n) => n.id)).toEqual([6, 5, 4]);
  });

  it("kad ih je malo, vraća koliko ima", () => {
    expect(josNovosti([novost(2), novost(1)], novost(1)).map((n) => n.id)).toEqual([2]);
  });
});

function utakmica(polja: Partial<Match> = {}): Match {
  // SAFETY: model članka čita samo id, timove, početak, natjecanje i allowDetail; ostala polja HNS tipa ne dira.
  return {
    id: 114648775,
    homeTeam: { name: "NK Vrapče" },
    awayTeam: { name: "NK Trešnjevka" },
    kickoffAtUtcMs: Date.UTC(2026, 11, 6, 10, 0),
    liveStatus: "PLAYED",
    competition: { name: "Treća NL Centar 26/27" },
    score: { home: { current: 2, half: 1 }, away: { current: 1, half: 0 } },
    ...polja,
  } as Match;
}

describe("utakmicaClanka", () => {
  const izvjestaj = novost(43, { sourceMatchId: 114648775 });

  it("novost sa sourceMatchId dobiva svoju utakmicu i link na nju", () => {
    expect(utakmicaClanka(izvjestaj, utakmica())).toEqual({
      utakmica: utakmica(),
      putanja: "/utakmice/vrapce-tresnjevka-2026-12-06-114648775",
    });
  });

  it("utakmica bez HNS stranice ostaje u članku, ali bez linka", () => {
    expect(utakmicaClanka(izvjestaj, utakmica({ allowDetail: false }))?.putanja).toBeNull();
  });

  it("bez sourceMatchId, bez odgovora HNS-a ili s tuđom utakmicom nema kartice", () => {
    expect(utakmicaClanka(novost(43), utakmica())).toBeNull();
    expect(utakmicaClanka(izvjestaj, null)).toBeNull();
    expect(utakmicaClanka(izvjestaj, utakmica({ id: 1 }))).toBeNull();
  });
});

describe("JSON-LD članka", () => {
  const clanak = novost(44, {
    slug: "prvi-koraci-split-2026",
    title: "Prvi koraci Split 2026.",
    excerpt: "Generacije 2018. do 2014. u Splitu.",
    date: "2026-10-20T08:00:00.000Z",
    updatedAt: "2026-10-21T09:30:00.000Z",
    thumbnailPath: "https://cdn.example/1.jpg",
    imagePaths: ["https://cdn.example/2.jpg"],
  });

  it("NewsArticle s kanonskim URL-om, datumima, slikama i klubom kao izdavačem", () => {
    expect(
      newsArticleJsonLd(clanak, { baseUrl: "https://nkvrapce.hr/", klub: "NK Vrapče", logo: "https://nkvrapce.hr/grb-336.webp" }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: "Prvi koraci Split 2026.",
      description: "Generacije 2018. do 2014. u Splitu.",
      datePublished: "2026-10-20T08:00:00.000Z",
      dateModified: "2026-10-21T09:30:00.000Z",
      image: ["https://cdn.example/1.jpg", "https://cdn.example/2.jpg"],
      author: {
        "@type": "SportsOrganization",
        name: "NK Vrapče",
        url: "https://nkvrapce.hr",
        logo: { "@type": "ImageObject", url: "https://nkvrapce.hr/grb-336.webp" },
      },
      publisher: {
        "@type": "SportsOrganization",
        name: "NK Vrapče",
        url: "https://nkvrapce.hr",
        logo: { "@type": "ImageObject", url: "https://nkvrapce.hr/grb-336.webp" },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://nkvrapce.hr/novosti/prvi-koraci-split-2026" },
      url: "https://nkvrapce.hr/novosti/prvi-koraci-split-2026",
    });
  });

  it("bez sažetka i slika ta polja izostaju", () => {
    const jsonLd = newsArticleJsonLd(novost(1), { baseUrl: "https://nkvrapce.hr", klub: "NK Vrapče", logo: null });

    expect(jsonLd).not.toHaveProperty("description");
    expect(jsonLd).not.toHaveProperty("image");
    expect(jsonLd.publisher).not.toHaveProperty("logo");
  });

  it("BreadcrumbList: Početna, Novosti, članak", () => {
    expect(breadcrumbNovosti(clanak, "https://nkvrapce.hr")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: "https://nkvrapce.hr/" },
        { "@type": "ListItem", position: 2, name: "Novosti", item: "https://nkvrapce.hr/novosti" },
        {
          "@type": "ListItem",
          position: 3,
          name: "Prvi koraci Split 2026.",
          item: "https://nkvrapce.hr/novosti/prvi-koraci-split-2026",
        },
      ],
    });
  });

  it("BreadcrumbList stranice liste: Početna, Novosti, stranica", () => {
    expect(breadcrumbListe(2, "https://nkvrapce.hr").itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Početna", item: "https://nkvrapce.hr/" },
      { "@type": "ListItem", position: 2, name: "Novosti", item: "https://nkvrapce.hr/novosti" },
      { "@type": "ListItem", position: 3, name: "Stranica 2", item: "https://nkvrapce.hr/novosti/stranica/2" },
    ]);
    expect(breadcrumbListe(1, "https://nkvrapce.hr").itemListElement).toHaveLength(2);
  });
});
