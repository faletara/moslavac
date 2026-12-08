import Image from "next/image";

/**
 * Uvodna zavjesa: zlatna ploha ispod plave, na plavoj grb i godina. Vidljiva
 * je samo kad skripta iz layouta ubaci `#uvod-stil`; animira je Pokret.
 */
export default function Uvod() {
  return (
    <div className="zavjesa-uvod" aria-hidden>
      <div data-uvod="zuta" className="zavjesa-uvod__zlato" />
      <div data-uvod="plava" className="zavjesa-uvod__plava">
        <div className="zavjesa-uvod__sadrzaj">
          <Image
            data-uvod="grb"
            src="/grb-336.webp"
            alt=""
            width={336}
            height={340}
            sizes="168px"
            className="zavjesa-uvod__grb"
          />
          <p className="zavjesa-uvod__natpis">
            <span data-uvod="natpis">
              Od <span data-uvod="godina">1900</span>.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
