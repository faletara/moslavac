import Image from "next/image";

/**
 * Lunatics: kvadratna fotka s naslovom na plavim trakama, a tekst stoji na
 * plavoj plohi koja kreće iza fotke i ide do desnog ruba stranice.
 */
export default function Fans() {
  return (
    <section
      className="mt-20 px-(--rub) tab:mt-[120px]"
      id="navijaci"
      aria-labelledby="navijaci-naslov"
    >
      <div className="relative grid grid-cols-1 items-end tab:grid-cols-[400px_1fr] tab:gap-14 desk:grid-cols-[520px_1fr]">
        <span
          aria-hidden
          className="zrno-plava absolute top-12 -right-4 bottom-0 left-[40%] tab:top-[72px] tab:right-[calc(var(--rub)*-1)] tab:bottom-24 tab:left-[220px] desk:left-[300px]"
        />
        <figure className="relative">
          <Image
            src="/navijaci/lunatics.jpg"
            alt="Transparent Lunatics 1993 na ogradi igrališta, igrač Vrapča u prvom planu"
            width={414}
            height={414}
            sizes="(width >= 1181px) 520px, (width >= 761px) 400px, calc(100vw - 72px)"
            className="aspect-square w-[calc(100%-40px)] object-cover object-[50%_45%] tab:size-[400px] desk:size-[520px]"
          />
          <h2
            id="navijaci-naslov"
            className="absolute bottom-5 left-3 flex flex-col items-start gap-1 text-2xl leading-[30px] font-bold italic tab:bottom-7 tab:left-6 tab:text-[32px] tab:leading-[38px]"
          >
            <span className="bg-plava px-3 py-1 text-bijela">Lunatics</span>
            <span className="bg-plava px-3 py-1 text-bijela">od 1993.</span>
          </h2>
        </figure>
        <div className="relative text-bijela max-tab:zrno-plava max-tab:-mx-4 max-tab:px-4 max-tab:pt-7 max-tab:pb-9 tab:max-w-[40ch] tab:pb-[136px]">
          <p className="text-lg leading-7 font-bold">Navijači Vrapča na tribini su od 1993.</p>
          <p className="mt-3.5 leading-[26px]">
            Transparent na ogradi i pozdrav momčadi nakon svake domaće utakmice.
            Pridruži im se na sljedećoj domaćoj utakmici.
          </p>
        </div>
      </div>
    </section>
  );
}
