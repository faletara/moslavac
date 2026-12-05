import Image from "next/image";
import { artikliLabel } from "@/lib/format";
import type { Shop } from "@/lib/shop";
import SectionHead from "./SectionHead";

const PRODUCTS_SHOWN = 3;

/** Popusti klupskog boxa, kako ih navodi navijaj.com u opisu boxa. */
const BOX_POPUSTI = [
  { kolicina: "3 artikla", popust: "−5 %" },
  { kolicina: "4 artikla", popust: "−7 %" },
  { kolicina: "5 i više", popust: "−10 % + boca" },
];

/**
 * Artikli s navijaj.com. Na mobitelu se proizvodi listaju vodoravno, s
 * hvatanjem na početak kartice.
 */
export default function ShopSection({ shop }: { shop: Shop }) {
  const products = shop.products.slice(0, PRODUCTS_SHOWN);
  const linkLabel =
    shop.total > PRODUCTS_SHOWN
      ? `Svih ${artikliLabel(shop.total)} na navijaj.com`
      : "Shop na navijaj.com";

  return (
    <section className="mt-20 px-(--rub) tab:mt-[120px]" id="shop" aria-labelledby="shop-naslov">
      <SectionHead
        label="Shop"
        title="Klupska oprema"
        titleId="shop-naslov"
        link={{ href: shop.categoryUrl, label: linkLabel }}
      />
      <div className="mt-8 grid grid-cols-1 items-start gap-8 desk:grid-cols-[300px_1fr]">
        <article className="ploha -mx-4 px-4 py-8 tab:mx-0 tab:px-8 tab:py-10">
          <h3 className="tip-h3">Složi klupski box</h3>
          <p className="mt-6 leading-[26px] font-bold">Što više artikala uzmeš, veći je popust.</p>
          <ul className="mt-5 leading-6 font-bold tabular-nums">
            {BOX_POPUSTI.map((red) => (
              <li
                key={red.kolicina}
                className="flex justify-between border-t border-bijela/30 py-2"
              >
                {red.kolicina} <b className="text-zuta">{red.popust}</b>
              </li>
            ))}
          </ul>
        </article>
        <div className="-mr-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pr-4 tab:mr-0 tab:grid tab:grid-cols-3 tab:gap-8 tab:overflow-visible tab:pr-0">
          {products.map((product) => (
            <article key={product.id} className="flex-[0_0_62%] snap-start">
              <a href={product.url} className="group block">
                <Image
                  src={product.imageUrl}
                  alt={product.imageAlt}
                  width={600}
                  height={750}
                  sizes="(width >= 1181px) 25vw, (width >= 761px) 33vw, 62vw"
                  className="aspect-[4/5] w-full bg-[#2b2b2b] object-cover"
                />
                <p className="mt-3.5 text-xl leading-6 font-bold italic group-hover:underline group-hover:underline-offset-[3px]">
                  {product.name}
                </p>
                <p className="mt-1.5 text-lg leading-6 font-extrabold tabular-nums">
                  {product.price}
                </p>
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
