"use client";

import { useEffect } from "react";
import { predUcitaj as button } from "./button";
import { predUcitaj as carousel } from "./carousel";
import { predUcitaj as menu } from "./menu";
import { predUcitaj as pagination } from "./pagination";
import { predUcitaj as tabs } from "./tabs";

/**
 * Nakon `load`, kad je preglednik slobodan, učita UI SDK dijelove koje
 * stranice koriste (vidi `lijeno.tsx`). Tada se pri navigaciji na klijentu
 * crtaju odmah, bez praznog trenutka dok stiže njihov komad.
 */
export default function PredUcitaj() {
  useEffect(() => {
    for (const ucitaj of [tabs, carousel, menu, pagination, button]) void ucitaj();
  }, []);

  return null;
}
