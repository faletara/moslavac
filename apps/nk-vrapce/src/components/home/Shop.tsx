import Image from "next/image";
import type { Shop as ShopData, ShopProduct } from "@/lib/shop";
import Vrpca from "./Vrpca";

/** Artikli koje klub ističe, tim redom; ostali idu iza njih. */
const ISTAKNUTO = [127742, 127599, 91498, 91495, 91494];

const BOX = /klupski box/iu;

function poredak(proizvodi: ShopProduct[]): ShopProduct[] {
  const istaknuti = ISTAKNUTO.flatMap((id) => proizvodi.find((p) => p.id === id) ?? []);

  return [...istaknuti, ...proizvodi.filter((p) => !istaknuti.includes(p))];
}

function Artikl({ proizvod }: { proizvod: ShopProduct }) {
  return (
    <a className="artikl" href={proizvod.url} target="_blank" rel="noopener" draggable={false}>
      <span className="artikl__slika">
        <Image src={proizvod.imageUrl} alt="" fill sizes="(min-width: 1000px) 280px, 62vw" draggable={false} />
        {BOX.test(proizvod.name) && <span className="naljepnica naljepnica--zlato artikl__oznaka">Složi svoj box</span>}
      </span>
      <span className="artikl__info">
        <span className="artikl__ime">{proizvod.name}</span>
        <span className="artikl__cijena">{proizvod.price}</span>
      </span>
    </a>
  );
}

/**
 * Shop na navijaj.com kao vrpca proizvoda, kao Momčad: slika na bijelom i plavi
 * blok s imenom i cijenom. Kupnja se otvara u novoj kartici.
 */
export default function Shop({ shop }: { shop: ShopData }) {
  const proizvodi = poredak(shop.products);

  if (proizvodi.length === 0) return null;

  return (
    <section className="shop" id="shop" aria-labelledby="shop-naslov">
      <div className="omot">
        <Vrpca
          label="Klupska oprema na navijaj.com"
          stavka={{ prethodni: "Prethodni proizvodi", sljedeci: "Sljedeći proizvodi" }}
          glava={
            <header className="vrpca__glava">
              <h2 className="glava__naslov" id="shop-naslov" data-p="naslov">
                Nosi <em>Vrapče</em>
              </h2>
              <a className="vrpca__sve" href={shop.categoryUrl} target="_blank" rel="noopener" data-p="gore">
                Sve na navijaj.com <span aria-hidden>↗</span>
              </a>
            </header>
          }
        >
          {proizvodi.map((p) => (
            <Artikl key={p.id} proizvod={p} />
          ))}
        </Vrpca>
      </div>
    </section>
  );
}
