import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProtoMomcad, { jeSmjer, podaciProto } from "@/components/momcad-proto/ProtoMomcad";

// Prototip tri smjera stranice momčadi; nije za tražilice ni sitemap.
export const metadata: Metadata = { title: "Momčad (prototip)", robots: { index: false, follow: false } };

export const revalidate = 86400;

export default async function ProtoKategorija({ params }: PageProps<"/proto/momcad/[smjer]/[kategorija]">) {
  const { smjer, kategorija } = await params;

  if (!jeSmjer(smjer)) notFound();

  const p = await podaciProto(kategorija);

  if (!p) notFound();

  return <ProtoMomcad smjer={smjer} {...p} />;
}
