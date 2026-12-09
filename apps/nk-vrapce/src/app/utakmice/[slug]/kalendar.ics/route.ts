import { icsUtakmice } from "@/lib/kalendar";
import { getTenant } from "@/lib/payload/getTenant";
import { BASE_URL } from "@/lib/siteUrl";
import { utakmica } from "@/lib/stranicaUtakmice";
import { idIzSluga } from "@/lib/kanonski";

// Isti rok kao stranica utakmice (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

/** "Dodaj u kalendar": `.ics` s jednom utakmicom, UID po HNS id-ju. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const id = idIzSluga(slug);
  const m = id == null ? null : await utakmica(id);

  if (!m || m.allowDetail === false) return new Response("Utakmica nije pronađena", { status: 404 });

  const tenant = await getTenant();
  const ics = icsUtakmice(m, { baseUrl: BASE_URL, klub: tenant.displayName, sada: Date.now() });

  if (!ics) return new Response("Utakmica nema termin", { status: 404 });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="utakmica-${m.id}.ics"`,
    },
  });
}
