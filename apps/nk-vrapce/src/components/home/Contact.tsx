import Image from "next/image";
import { KLUB } from "@/lib/club";
import SectionHead from "./SectionHead";

/** Adresa i brojevi na plavoj kartici, uz fotku igrališta. */
export default function Contact() {
  return (
    <section className="mt-20 px-(--rub) tab:mt-[120px]" id="kontakt" aria-labelledby="kontakt-naslov">
      <SectionHead
        label="Kontakt"
        title="Igralište Vrapče"
        titleId="kontakt-naslov"
        link={{ href: KLUB.karta, label: "Otvori kartu" }}
      />
      <div className="mt-8 grid grid-cols-1 gap-4 tab:grid-cols-2">
        <article className="ploha -mx-4 px-4 py-9 tab:mx-0 tab:px-10 tab:pt-12 tab:pb-11">
          <h3 className="text-[30px] leading-9 font-bold italic">
            {KLUB.adresa}
            <br />
            {KLUB.posta}
          </h3>
          <dl className="mt-[22px] grid grid-cols-[auto_1fr] gap-x-[18px] gap-y-1.5 leading-6">
            <dt className="font-bold">Mobitel</dt>
            <dd>
              <a className="border-b-2 border-zuta hover:text-zuta" href={KLUB.mobitel.href}>
                {KLUB.mobitel.label}
              </a>
            </dd>
            <dt className="font-bold">Telefon</dt>
            <dd>
              <a className="border-b-2 border-zuta hover:text-zuta" href={KLUB.telefon.href}>
                {KLUB.telefon.label}
              </a>
            </dd>
            <dt className="font-bold">E-mail</dt>
            <dd className="min-w-0 break-words">
              <a className="border-b-2 border-zuta hover:text-zuta" href={`mailto:${KLUB.email}`}>
                {KLUB.email}
              </a>
            </dd>
          </dl>
        </article>
        <figure className="relative min-h-[260px] tab:min-h-[360px]">
          <Image
            src="/igraliste.jpg"
            alt="Trening na igralištu Vrapče"
            fill
            sizes="(width >= 761px) 50vw, 100vw"
            className="object-cover"
          />
          <figcaption className="absolute bottom-0 left-0 bg-bijela px-2.5 py-1.5 text-[13px] leading-[18px] font-bold">
            Igralište Vrapče
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
