import type { Metadata } from "next";
import StranicaRasporeda, { metadataRasporeda } from "@/components/raspored/Stranica";

// Raspored se mijenja dnevno; rezultat uživo stiže preko LiveMatch rute (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export function generateMetadata(): Promise<Metadata> {
  return metadataRasporeda(null);
}

export default function UtakmicePage() {
  return <StranicaRasporeda kategorija={null} />;
}
