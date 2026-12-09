const KRATICE: Record<string, string> = {
  "jd.": "nakon jedanaesteraca",
  "pr.": "nakon produžetaka",
};

/** Dodatak rezultatu ("jd. 4:5", "pr.") s kraticom koju čitač ekrana i miš razviju. */
export default function Dodatak({ tekst }: { tekst: string }) {
  const [kratica, ...ostalo] = tekst.split(" ");
  const naslov = KRATICE[kratica];

  if (!naslov) return tekst;

  return (
    <>
      <abbr title={naslov}>{kratica}</abbr>
      {ostalo.length > 0 && ` ${ostalo.join(" ")}`}
    </>
  );
}
