"use client";

import { ArrowUpRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { KLUB } from "@/lib/club";
import { jeTrenutna, type Poveznica } from "@/lib/navigacija";

function sModifikatorom(event: MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/**
 * Sheet "Više" s donjeg ruba: Novosti, Škola, Tribina, Kontakt i Shop.
 * shadcn Sheet iz `ui` paketa (Radix Dialog) drži fokus u sebi, zatvara se
 * Escapeom, klikom na pozadinu i gumbom, i vraća fokus na "Više".
 * Na početnoj sidro sekcije prvo zatvori sheet, a skok i fokus na sekciju
 * slijede kad se zatvori, da zaključano skrolanje ne poništi skok. Poveznica
 * na drugu stranicu navigira odmah, a sheet se zatvori s njom.
 */
export default function Vise({
  poveznice,
  putanja,
  aktivno,
  otvoren = false,
  ikona,
}: {
  poveznice: Poveznica[];
  putanja: string;
  aktivno: boolean;
  otvoren?: boolean;
  ikona: ReactNode;
}) {
  const [open, setOpen] = useState(otvoren);
  const sidro = useRef<string | null>(null);
  const naPocetnoj = putanja === "/";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="dtraka__stavka" data-aktivno={aktivno || open ? "" : undefined}>
        {ikona}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="vise"
        onCloseAutoFocus={(event) => {
          const hash = sidro.current;
          const cilj = hash ? document.getElementById(hash.slice(1)) : null;

          sidro.current = null;

          if (!hash || !cilj) return;

          event.preventDefault();
          history.pushState(null, "", hash);
          cilj.scrollIntoView();

          // Fokus ide na sekciju, da čitač ekrana i Tab nastave odande.
          if (!cilj.hasAttribute("tabindex")) cilj.setAttribute("tabindex", "-1");

          cilj.focus({ preventScroll: true });
        }}
      >
        <div className="vise__rucka" aria-hidden />
        <div className="vise__vrh">
          <span className="vise__grb">
            <Image src="/grb-128.webp" alt="" width={128} height={130} sizes="36px" />
            <SheetTitle className="vise__naslov">Više</SheetTitle>
          </span>
          <SheetDescription className="sr-only">Ostale stranice i sekcije NK Vrapče</SheetDescription>
          <SheetClose className="vise__zatvori" aria-label="Zatvori">
            <X aria-hidden strokeWidth={2} />
          </SheetClose>
        </div>
        <nav aria-label="Više">
          <ul className="vise__popis">
            {poveznice.map((p, i) => {
              const sadrzaj = (
                <>
                  <span className="vise__broj" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="vise__tekst">
                    <span className="vise__ime">{p.label}</span>
                    {p.opis && <span className="vise__opis">{p.opis}</span>}
                  </span>
                  {p.vanjska ? (
                    <ArrowUpRight className="vise__strelica" aria-hidden strokeWidth={2} />
                  ) : (
                    <span className="vise__strelica" aria-hidden>
                      →
                    </span>
                  )}
                </>
              );

              return (
                <li key={p.href}>
                  {p.vanjska ? (
                    <a className="vise__veza" href={p.href} target="_blank" rel="noopener">
                      {sadrzaj}
                      <span className="sr-only"> (otvara se u novoj kartici)</span>
                    </a>
                  ) : (
                    <Link
                      className="vise__veza"
                      href={p.href}
                      prefetch={false}
                      aria-current={jeTrenutna(p.href, putanja) ? "page" : undefined}
                      onClick={(event) => {
                        if (sModifikatorom(event)) return;

                        if (naPocetnoj && p.href.startsWith("/#")) {
                          event.preventDefault();
                          sidro.current = p.href.slice(1);
                        }

                        setOpen(false);
                      }}
                    >
                      {sadrzaj}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="vise__dno">
          {KLUB.adresa} · <a href={KLUB.mobitel.href}>{KLUB.mobitel.label}</a>
        </p>
      </SheetContent>
    </Sheet>
  );
}
