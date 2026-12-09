"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { pluralForm } from "@/lib/helpers/plural";

const UTAKMICA = { one: "utakmica", few: "utakmice", many: "utakmica" };
const NATJECANJE = { one: "natjecanje", few: "natjecanja", many: "natjecanja" };

/**
 * Preklopni popis (shadcn Accordion). Otvoren popis se renderira na serveru;
 * utakmice sklopljenih popisa i dalje linkaju stranice natjecanja i sitemap.
 */
export default function Nastupi({
  id,
  otvoren,
  broj,
  naslov,
  vrsta = "utakmica",
  children,
}: {
  id: string;
  otvoren: boolean;
  broj: number;
  naslov?: React.ReactNode;
  vrsta?: "utakmica" | "natjecanja";
  children: React.ReactNode;
}) {
  return (
    <Accordion type="single" collapsible defaultValue={otvoren ? id : undefined} className="prf-preklop">
      <AccordionItem value={id} className="prf-preklop__stavka">
        <AccordionTrigger className="prf-preklop__okidac">
          <span className="prf-preklop__naslov">
            {naslov ?? "Utakmice"}
            <span className="prf-preklop__broj">
              {broj} {pluralForm(broj, vrsta === "utakmica" ? UTAKMICA : NATJECANJE)}
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="prf-preklop__sadrzaj">
          {children}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
