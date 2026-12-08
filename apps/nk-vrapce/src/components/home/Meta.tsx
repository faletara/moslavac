/**
 * Red metapodataka (kolo, natjecanje, dan, igralište): stavke dijeli tanka
 * okomita crta umjesto niza srednjih točaka. Prazne stavke otpadaju.
 */
export default function Meta({
  stavke,
  className,
}: {
  stavke: (string | null | undefined | false)[];
  className?: string;
}) {
  const prikaz = stavke.filter((s): s is string => Boolean(s));

  if (prikaz.length === 0) return null;

  return (
    <p className={`meta${className ? ` ${className}` : ""}`}>
      {prikaz.map((s, i) => (
        <span key={i}>{s}</span>
      ))}
    </p>
  );
}
