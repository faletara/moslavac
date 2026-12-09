import "server-only";
import { z } from "zod";

/**
 * Klupski artikli s navijaj.com (WooCommerce Store API, kategorija 1881 =
 * NK Vrapče). Javni API bez ključa; osvježava se jednom na sat. Pad dohvata
 * vraća `null`, pa stranica sekciju shopa ne prikazuje.
 */
const CATEGORY_ID = 1881;

const STORE_URL = `https://navijaj.com/wp-json/wc/store/v1/products?category=${CATEGORY_ID}&per_page=100`;

const SHOP_TTL = 3600;

const productSchema = z.object({
  id: z.number(),
  name: z.string(),
  permalink: z.string().url(),
  prices: z.object({
    price: z.string(),
    currency_minor_unit: z.number(),
    currency_decimal_separator: z.string(),
    currency_prefix: z.string(),
    currency_suffix: z.string(),
  }),
  images: z.array(
    z.object({
      src: z.string().url(),
      thumbnail: z.string().url(),
      alt: z.string(),
    }),
  ),
  categories: z.array(z.object({ id: z.number(), link: z.string().url() })),
});

export interface ShopProduct {
  id: number;
  name: string;
  url: string;
  price: string;
  imageUrl: string;
  imageAlt: string;
}

export interface Shop {
  products: ShopProduct[];
  total: number;
  categoryUrl: string;
}

/** "Klupski box Nk Vrapče" → "Klupski box". */
function productName(name: string): string {
  return name.replace(/\s+nk vrapče$/iu, "").trim();
}

function formatPrice(prices: z.output<typeof productSchema>["prices"]): string {
  const minor = prices.currency_minor_unit;
  const value = (Number(prices.price) / 10 ** minor).toFixed(minor);

  return `${prices.currency_prefix}${value.replace(".", prices.currency_decimal_separator)}${prices.currency_suffix}`;
}

export async function fetchShop(revalidate = SHOP_TTL): Promise<Shop | null> {
  try {
    const response = await fetch(STORE_URL, {
      headers: { Accept: "application/json" },
      next: { revalidate, tags: ["navijaj-shop"] },
    });

    if (!response.ok) {
      console.error(`navijaj.com: ${response.status} ${response.statusText}`);

      return null;
    }

    const parsed = z.array(productSchema).safeParse(await response.json());

    if (!parsed.success) {
      console.error("navijaj.com: neočekivan oblik odgovora", parsed.error.issues);

      return null;
    }

    const products = parsed.data.flatMap((product): ShopProduct[] => {
      const image = product.images[0];

      if (!image) return [];

      return [
        {
          id: product.id,
          name: productName(product.name),
          url: product.permalink,
          price: formatPrice(product.prices),
          imageUrl: image.thumbnail,
          imageAlt: image.alt || productName(product.name),
        },
      ];
    });

    const categoryUrl = parsed.data
      .flatMap((product) => product.categories)
      .find((category) => category.id === CATEGORY_ID)?.link;

    if (products.length === 0 || !categoryUrl) return null;

    return { products, total: parsed.data.length, categoryUrl };
  } catch (error) {
    console.error("navijaj.com: dohvat nije uspio", error);

    return null;
  }
}
