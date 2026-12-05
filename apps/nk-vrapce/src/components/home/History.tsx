import SectionHead from "./SectionHead";

const GODINE = [
  {
    godina: "1979.",
    tekst: "Obnova kluba, nakon imena Vrapče-Mladost, Šparta-Vrapče i Šparta-Elektra.",
  },
  { godina: "1990.", tekst: "Osvojen Kup ZNS-a." },
  { godina: "1992.-1997.", tekst: "Pet sezona u 2. HNL." },
  { godina: "2×", tekst: "Osmina finala Kupa protiv Hajduka, 1990./91. i 2018./19." },
];

/** Povijest kluba na velikoj plavoj plohi preko cijele širine. */
export default function History() {
  return (
    <section
      className="mt-20 px-(--rub) tab:mt-[120px]"
      id="povijest"
      aria-labelledby="povijest-naslov"
    >
      <SectionHead label="Klub" title="Klub iz Vrapča od 1938." titleId="povijest-naslov" />
      <div className="ploha mx-[calc(var(--rub)*-1)] mt-8 px-4 pt-12 pb-10 tab:pt-[72px] tab:pr-[calc(var(--rub)+56px)] tab:pb-16 tab:pl-[calc(var(--rub)+70px)]">
        <p className="text-[30px] leading-[37px] font-bold italic tab:text-[46px] tab:leading-[54px]">
          Osnovan 1938.
          <span className="block tab:pl-14">U ratu je gotovo cijela</span>
          <span className="block tab:pl-14">momčad otišla u partizane.</span>
        </p>
        <dl className="mt-10 grid max-w-[1080px] grid-cols-1 gap-x-10 gap-y-[22px] tabular-nums tab:grid-cols-2 desk:grid-cols-4">
          {GODINE.map((red) => (
            <div key={red.godina}>
              <dt className="text-[30px] leading-none font-extrabold text-zuta italic">
                {red.godina}
              </dt>
              <dd className="mt-2 text-[15px] leading-[22px] font-medium">{red.tekst}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-9 leading-6 font-bold">
          Iz naše škole ponikli su Mario Šitum i Ivan Graf.
        </p>
      </div>
    </section>
  );
}
