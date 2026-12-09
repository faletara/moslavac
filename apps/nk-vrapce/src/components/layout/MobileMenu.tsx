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
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { KLUB } from "@/lib/club";
import type { Sekcija } from "@/lib/home";
import { hrefSidra, izbornik } from "./nav";

function Crte() {
  return (
    <span className="zaglavlje__crte" aria-hidden>
      <i />
      <i />
    </span>
  );
}

/**
 * Izbornik ispod 1181 px: UI SDK Drawer s gornjeg ruba preko cijelog ekrana,
 * sa sekcijama u verzalu. Drži fokus u sebi, zatvara se Escapeom i
 * vraća fokus na gumb. Poveznica prvo zatvori izbornik, a skok na sidro
 * slijedi kad se drawer zatvori, da zaključano skrolanje ne poništi skok.
 */
export default function MobileMenu({ sekcije }: { sekcije: Sekcija[] }) {
  const [open, setOpen] = useState(false);
  const pendingHash = useRef<string | null>(null);
  const naPocetnoj = usePathname() === "/";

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
              {izbornik(sekcije).map((link) => (
                <li key={link.href}>
                  <a
                    href={hrefSidra(link.href, naPocetnoj)}
                    onClick={(event) => {
                      // Izvan početne poveznica normalno vodi na početnu.
                      if (!naPocetnoj) return;
                      event.preventDefault();
                      pendingHash.current = link.href;
                      setOpen(false);
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <p className="izbornik__dno">
            {KLUB.adresa} · <a href={KLUB.mobitel.href}>{KLUB.mobitel.label}</a>
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
