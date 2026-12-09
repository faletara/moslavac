import type { Metadata } from "next";
import Lista from "@/components/novosti/Lista";
import { stranicaNovosti } from "@/lib/stranicaNovosti";

// Statična lista; nova novost stiže preko CMS webhooka (`/api/revalidate`). Mora ostati literal.
export const revalidate = 86400;

const description = "Novosti NK Vrapče: izvještaji s utakmica, turniri škole nogometa i događanja u klubu.";

export const metadata: Metadata = {
  title: "Novosti",
  description,
  alternates: { canonical: "/novosti" },
  openGraph: { type: "website", title: "Novosti | NK Vrapče", description },
  twitter: { card: "summary_large_image", title: "Novosti | NK Vrapče", description },
};

export default async function NovostiPage() {
  const { content, totalPages } = await stranicaNovosti(1);

  return <Lista novosti={content} broj={1} ukupno={Math.max(totalPages, 1)} />;
}
