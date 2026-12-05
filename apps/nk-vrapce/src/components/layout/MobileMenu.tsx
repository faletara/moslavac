"use client";

import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import { useEffect, useRef, useState } from "react";
import { DESNA_NAVIGACIJA, GLAVNA_NAVIGACIJA } from "./nav";

const SVE_POVEZNICE = [...GLAVNA_NAVIGACIJA, ...DESNA_NAVIGACIJA];

/**
 * Drawer klizi oprugom (Web Animations API), a stranica ne smije imati
 * pokreta. Svaku animaciju dijelova drawera odmah dovodimo do kraja, pa se
 * izbornik pojavi i nestane bez prijelaza. Nekoliko okvira jer drawer
 * animaciju pokreće tek kad izmjeri sadržaj.
 */
function finishDrawerMotion(frames = 4) {
  document.querySelectorAll<HTMLElement>('[data-slot^="drawer"]').forEach((el) => {
    el.getAnimations().forEach((animation) => animation.finish());
  });

  if (frames > 1) {
    requestAnimationFrame(() => finishDrawerMotion(frames - 1));
  }
}

/**
 * Izbornik ispod 1181 px: UI SDK Drawer s desnog ruba. Drži fokus u sebi,
 * zatvara se Escapeom ili dodirom pozadine i vraća fokus na gumb. Poveznica
 * prvo zatvori izbornik, a skok na sidro slijedi kad se drawer zatvori, da
 * zaključano skrolanje stranice ne poništi skok.
 */
export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pendingHash = useRef<string | null>(null);

  useEffect(() => {
    finishDrawerMotion();
  }, [open]);

  return (
    <Drawer
      side="right"
      open={open}
      onOpenChange={setOpen}
      preventEdgeSwipe
      onOpenChangeComplete={(isOpen) => {
        if (isOpen || !pendingHash.current) return;
        window.location.hash = pendingHash.current;
        pendingHash.current = null;
      }}
    >
      <DrawerTrigger className="bg-zuta px-2.5 py-[7px] text-[13px] leading-none font-bold tracking-[.03em] text-plava uppercase desk:hidden">
        Izbornik
      </DrawerTrigger>
      <DrawerBackdrop className="bg-plava/60" />
      <DrawerContent className="ploha flex h-dvh w-full max-w-[420px] flex-col overscroll-contain">
        <div className="flex h-10 items-center justify-between px-4">
          <DrawerTitle className="text-[13px] leading-none font-bold tracking-[.03em] uppercase">
            Izbornik
          </DrawerTitle>
          <DrawerClose className="bg-zuta px-2.5 py-[7px] text-[13px] leading-none font-bold tracking-[.03em] text-plava uppercase">
            Zatvori
          </DrawerClose>
        </div>
        <nav aria-label="Izbornik" className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-8">
          <ul>
            {SVE_POVEZNICE.map((link) => (
              <li key={link.href} className="border-b border-bijela/30">
                <a
                  href={link.href}
                  onClick={(event) => {
                    event.preventDefault();
                    pendingHash.current = link.href;
                    setOpen(false);
                  }}
                  className="flex min-h-14 items-center text-[26px] leading-none font-bold italic hover:text-zuta"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </DrawerContent>
    </Drawer>
  );
}
