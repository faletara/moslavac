"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kalendar } from "@/components/utakmica/Ikone";
import type { PoveznicePretplate } from "@/lib/kalendar";

/**
 * Poziv na pretplatu na `.ics` feed kategorije (ili svih kategorija):
 * `webcal://` za kalendar na uređaju, Google kalendar po URL-u feeda i
 * kopiranje poveznice za sve ostale. Izbornik ostaje otvoren nakon kopiranja
 * da potvrda bude vidljiva i čitaču ekrana.
 */
export default function Pretplata({
  naziv,
  poveznice,
}: {
  naziv: string;
  poveznice: PoveznicePretplate;
}) {
  const [kopirano, setKopirano] = useState(false);

  async function kopiraj() {
    try {
      await navigator.clipboard.writeText(poveznice.https);
      setKopirano(true);
    } catch {
      // Bez dozvole za međuspremnik poveznica ostaje vidljiva u izborniku za ručno kopiranje.
      setKopirano(false);
    }
  }

  return (
    <DropdownMenu onOpenChange={(otvoren) => !otvoren && setKopirano(false)}>
      <DropdownMenuTrigger className="gumb gumb--zlato gumb--malo pretplata">
        <Kalendar />
        Pretplati se na kalendar
        <ChevronDownIcon className="pretplata__znak" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={16} className="pretplata__izbornik">
        <DropdownMenuLabel className="pretplata__naslov">
          {naziv}
          <span>Nove i pomaknute utakmice same stižu u kalendar.</span>
        </DropdownMenuLabel>
        <DropdownMenuItem asChild className="pretplata__stavka">
          <a href={poveznice.webcal}>
            Kalendar na mobitelu
            <small>iPhone, Mac, Outlook</small>
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="pretplata__stavka">
          <a href={poveznice.google} target="_blank" rel="noopener">
            Google kalendar
            <small>Android i web</small>
            <span className="sr"> (otvara Google kalendar)</span>
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="pretplata__crta" />
        <DropdownMenuItem
          className="pretplata__stavka"
          onSelect={(e) => {
            e.preventDefault();
            void kopiraj();
          }}
        >
          {kopirano ? "Poveznica kopirana" : "Kopiraj poveznicu"}
          <small className="pretplata__url">{poveznice.https}</small>
        </DropdownMenuItem>
        <p className="sr" role="status" aria-live="polite">
          {kopirano ? "Poveznica na kalendar kopirana" : ""}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
