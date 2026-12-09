"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa6";
import { Button } from "@/components/ui/button";

/** Dijeljenje na kraju članka: WhatsApp, Facebook i kopiranje linka. */
export default function Dijeli({ url, naslov }: { url: string; naslov: string }) {
  const [stanje, setStanje] = useState<"miruje" | "kopirano" | "nije">("miruje");
  const tekst = encodeURIComponent(`${naslov} ${url}`);

  async function kopiraj() {
    // Preglednik bez dozvole za međuspremnik odbije upis; tada to i kažemo.
    const uspjeh = await navigator.clipboard.writeText(url).then(
      () => true,
      () => false,
    );

    setStanje(uspjeh ? "kopirano" : "nije");
    window.setTimeout(() => setStanje("miruje"), 2500);
  }

  return (
    <section className="dijeli" aria-labelledby="dijeli-naslov">
      <h2 className="dijeli__naslov" id="dijeli-naslov">
        Podijeli
      </h2>
      <div className="dijeli__gumbi">
        <Button asChild variant="ghost" className="dijeli__gumb">
          <a href={`https://wa.me/?text=${tekst}`} target="_blank" rel="noopener">
            <FaWhatsapp aria-hidden />
            WhatsApp
            <span className="sr"> (otvara novi prozor)</span>
          </a>
        </Button>
        <Button asChild variant="ghost" className="dijeli__gumb">
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener"
          >
            <FaFacebookF aria-hidden />
            Facebook
            <span className="sr"> (otvara novi prozor)</span>
          </a>
        </Button>
        <Button type="button" variant="ghost" className="dijeli__gumb" onClick={kopiraj}>
          {stanje === "kopirano" ? <Check aria-hidden /> : <Link2 aria-hidden />}
          {stanje === "kopirano" ? "Kopirano" : stanje === "nije" ? "Kopirajte iz adresne trake" : "Kopiraj link"}
        </Button>
      </div>
      <p className="sr" aria-live="polite">
        {stanje === "kopirano" ? "Link je kopiran." : stanje === "nije" ? "Link nije kopiran." : ""}
      </p>
    </section>
  );
}
