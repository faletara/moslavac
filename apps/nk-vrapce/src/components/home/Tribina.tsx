import CircularGallery, { type GalleryItem } from "./CircularGallery";

const SLIKE: GalleryItem[] = [
  { image: "/lunatics/grafika-krigla.jpg", alt: "Lunatics grafika: navijač s kriglom u crvenoj jakni, natpis Lunatics 1993 Vrapče, Naša boja, naš ponos" },
  { image: "/navijaci/lunatics.jpg", alt: "Igrač Vrapča ispred tribine, na ogradi transparent Lunatics Dirty Old Hood" },
  { image: "/lunatics/grafika-grb-1993.jpg", alt: "Lunatics grafika: navijači s bakljama ispred grba, natpis Lunatics Vrapče 1993" },
  { image: "/foto/pozdrav-tribini.jpg", alt: "Igrači Vrapča u žutim dresovima podignutih ruku pozdravljaju tribinu" },
  { image: "/lunatics/grafika-vrata.jpg", alt: "Lunatics grafika: kovana vrata i zgrada u noći, natpis Lunatics Vrapče" },
  { image: "/lunatics/grafika-marama.jpg", alt: "Lunatics grafika: crtani navijač s maramom na plavoj podlozi, žuti natpis Lunatics Vrapče" },
  { image: "/foto/slavlje-gola.jpg", alt: "Igrači Vrapča u zagrljaju slave gol" },
  { image: "/lunatics/logo-zgrada.jpg", alt: "Lunatics logo: gotička slova Lunatics Vrapče i crtež zgrade" },
];

/** Lunatics od 1993.: naslov i galerija navijačkih grafika i fotki (React Bits Circular Gallery). */
export default function Tribina() {
  return (
    <section className="tribina" id="tribina" aria-labelledby="tribina-naslov">
      <div className="omot tribina__uvod">
        <h2 className="tribina__naslov" id="tribina-naslov" data-p="naslov">
          <em className="crtkano">Lunatics</em> <span>od 1993.</span>
        </h2>
      </div>

      <CircularGallery
        className="tribina__galerija"
        aria-label="Lunatics: navijačke grafike i fotke"
        items={SLIKE}
        showTitles={false}
        font="400 24px Anton"
        bend={2}
        borderRadius={0.03}
        itemSize={1}
        itemAspect={1}
        gap={0.12}
        snap
        openOnClick
      />
    </section>
  );
}
