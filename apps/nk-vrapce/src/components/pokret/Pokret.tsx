"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import "./pokret.css";
import { type Ciscenje, skrolUlazi } from "./ulazi";
import { magnet, trakaPodstranice, uvodPocetne } from "./uvod";

const meta = (ime: string) => document.head.querySelector(`meta[name="${ime}"]`);

function kreni() {
  if (meta("pokret-go")) return;
  const m = document.createElement("meta");
  m.name = "pokret-go";
  document.head.appendChild(m);
}

/** Pokreće uvod početne (jednom po sesiji, vidi PRIJE_CRTANJA) i ulaze na svakoj stranici. */
export default function Pokret() {
  const putanja = usePathname();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      kreni();
      return;
    }
    const ugasi: Ciscenje[] = [];
    const okvir = requestAnimationFrame(() => {
      if (meta("pokret-uvod") && putanja === "/") ugasi.push(uvodPocetne());
      kreni();
      ugasi.push(skrolUlazi(), magnet());
      if (putanja !== "/") ugasi.push(trakaPodstranice());
    });
    // uvod se odigra jednom; povratak na početnu ga ne ponavlja
    const t = setTimeout(() => meta("pokret-uvod")?.remove(), 4000);
    return () => {
      cancelAnimationFrame(okvir);
      clearTimeout(t);
      ugasi.forEach((u) => u());
    };
  }, [putanja]);

  return null;
}
