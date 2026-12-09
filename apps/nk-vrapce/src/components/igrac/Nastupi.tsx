import { pluralForm } from "@/lib/helpers/plural";

const UTAKMICA = { one: "utakmica", few: "utakmice", many: "utakmica" };
const NATJECANJE = { one: "natjecanje", few: "natjecanja", many: "natjecanja" };

/**
 * Preklopni popis kao `<details>`: sadržaj je uvijek u HTML-u (tražilice i
 * čitači ga vide i sklopljenog), a otvara se bez JavaScripta.
 */
export default function Nastupi({
  otvoren,
  broj,
  naslov,
  vrsta = "utakmica",
  children,
}: {
  otvoren: boolean;
  broj: number;
  naslov?: React.ReactNode;
  vrsta?: "utakmica" | "natjecanja";
  children: React.ReactNode;
}) {
  return (
    <details className="prf-preklop" open={otvoren}>
      <summary className="prf-preklop__okidac">
        <span className="prf-preklop__naslov">
          {naslov ?? "Utakmice"}
          <span className="prf-preklop__broj">
            {broj} {pluralForm(broj, vrsta === "utakmica" ? UTAKMICA : NATJECANJE)}
          </span>
        </span>
        <svg className="prf-preklop__strelica" viewBox="0 0 24 24" aria-hidden>
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
        </svg>
      </summary>
      <div className="prf-preklop__sadrzaj">{children}</div>
    </details>
  );
}
