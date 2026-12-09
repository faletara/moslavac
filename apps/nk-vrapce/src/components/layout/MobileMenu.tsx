"use client";

import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type MouseEvent } from "react";
import { KLUB } from "@/lib/club";
import { jeTrenutna, type Poveznica } from "@/lib/navigacija";
import Crte from "./Crte";

function sModifikatorom(event: MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/**
 * Izbornik ispod 1024 px: UI SDK Drawer s gornjeg ruba preko cijelog ekrana.
 * Prave stranice su u verzalu, ispod njih manje sekcije početne i trgovina.
 * Drži fokus u sebi, zatvara se Escapeom i vraća fokus na gumb. Trenutna
 * stranica je zlatna i nosi `aria-current="page"`.
 * Na početnoj sidro prvo zatvori izbornik, a skok slijedi kad se drawer
 * zatvori, da zaključano skrolanje ne poništi skok. Poveznica na stranicu
 * navigira odmah i zatvori izbornik.
 * Zaglavlje ga učita poslije hidratacije; `otvoren` je klik na gumb prije toga.
 */
export default function MobileMenu({
  poveznice,
  otvoren = false,
}: {
  poveznice: Poveznica[];
  otvoren?: boolean;
}) {
  const [open, setOpen] = useState(otvoren);
  const pendingHash = useRef<string | null>(null);
  const putanja = usePathname();
  const naPocetnoj = putanja === "/";
  const stranice = poveznice.filter((p) => p.vrsta === "stranica");
  const ostalo = poveznice.filter((p) => p.vrsta !== "stranica");

  function zatvori(event: MouseEvent, href: string) {
    if (sModifikatorom(event)) return;

    if (naPocetnoj && href.startsWith("/#")) {
      event.preventDefault();
      pendingHash.current = href.slice(1);
    }

    setOpen(false);
  }

  return (
    <Drawer
      side="top"
      open={open}
      onOpenChange={setOpen}
      preventEdgeSwipe
      onOpenChangeComplete={(isOpen) => {
        if (isOpen || !pendingHash.current) return;

        document.querySelector(pendingHash.current)?.scrollIntoView();
        history.replaceState(null, "", pendingHash.current);
        pendingHash.current = null;
      }}
    >
      <DrawerTrigger className="zaglavlje__izbornik" aria-label="Otvori izbornik">
        <Crte />
      </DrawerTrigger>
      <DrawerBackdrop className="izbornik__pozadina" />
      <DrawerContent className="izbornik">
        <div className="izbornik__vrh">
          <span className="zaglavlje__grb">
            <Image src="/grb-128.webp" alt="" width={128} height={130} sizes="44px" />
            <DrawerTitle className="zaglavlje__ime">
              NK Vrapče<small>od 1938.</small>
            </DrawerTitle>
          </span>
          <DrawerClose className="zaglavlje__izbornik" data-otvoreno="" aria-label="Zatvori izbornik">
            <Crte />
          </DrawerClose>
        </div>
        <div className="izbornik__tijelo">
          <nav aria-label="Mobilna navigacija">
            <ol>
              {stranice.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    prefetch={false}
                    aria-current={jeTrenutna(p.href, putanja) ? "page" : undefined}
                    onClick={(event) => zatvori(event, p.href)}
                  >
                    {p.label}
                  </Link>
                </li>
              ))}
            </ol>
            <ul className="izbornik__ostalo">
              {ostalo.map((p) => (
                <li key={p.href}>
                  {p.vrsta === "vanjska" ? (
                    <a href={p.href} target="_blank" rel="noopener">
                      {p.label} <span aria-hidden>↗</span>
                      <span className="sr-only"> (otvara se u novoj kartici)</span>
                    </a>
                  ) : (
                    <Link href={p.href} prefetch={false} onClick={(event) => zatvori(event, p.href)}>
                      {p.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <p className="izbornik__dno">
            {KLUB.adresa} · <a href={KLUB.mobitel.href}>{KLUB.mobitel.label}</a>
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
