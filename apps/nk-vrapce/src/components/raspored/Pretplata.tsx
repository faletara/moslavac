"use client";

import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/sdk/menu";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { Kalendar } from "@/components/utakmica/Ikone";
import type { PoveznicePretplate } from "@/lib/kalendar";

/**
 * Poziv na pretplatu na `.ics` feed kategorije (ili svih kategorija):
 * `webcal://` za kalendar na uređaju, Google kalendar po URL-u feeda i
 * kopiranje poveznice za sve ostale (UI SDK Menu). Izbornik ostaje otvoren
 * nakon kopiranja da potvrda bude vidljiva i čitaču ekrana.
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
    <Menu onOpenChange={(otvoren) => !otvoren && setKopirano(false)}>
      <MenuTrigger className="gumb gumb--zlato gumb--malo pretplata">
        <Kalendar />
        Pretplati se na kalendar
        <ChevronDownIcon className="pretplata__znak" aria-hidden />
      </MenuTrigger>
      <MenuContent align="end" sideOffset={8} collisionPadding={16} className="pretplata__izbornik">
        <MenuGroup>
          <MenuGroupLabel className="pretplata__naslov">
            {naziv}
            <span>Nove i pomaknute utakmice same stižu u kalendar.</span>
          </MenuGroupLabel>
          <MenuItem render={<a href={poveznice.webcal} />} className="pretplata__stavka">
            Kalendar na mobitelu
            <small>iPhone, Mac, Outlook</small>
          </MenuItem>
          <MenuItem
            render={<a href={poveznice.google} target="_blank" rel="noopener" />}
            className="pretplata__stavka"
          >
            Google kalendar
            <small>Android i web</small>
            <span className="sr"> (otvara Google kalendar)</span>
          </MenuItem>
          <MenuSeparator className="pretplata__crta" />
          <MenuItem className="pretplata__stavka" closeOnSelect={false} onSelect={() => void kopiraj()}>
            {kopirano ? "Poveznica kopirana" : "Kopiraj poveznicu"}
            <small className="pretplata__url">{poveznice.https}</small>
          </MenuItem>
        </MenuGroup>
        <p className="sr" role="status" aria-live="polite">
          {kopirano ? "Poveznica na kalendar kopirana" : ""}
        </p>
      </MenuContent>
    </Menu>
  );
}
