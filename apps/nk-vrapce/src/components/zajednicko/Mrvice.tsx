import Link from "next/link";

export interface Mrvica {
  naziv: string;
  /** Bez putanje je trenutna stranica. */
  href?: string;
}

/**
 * Mrvice na vrhu svake stranice, uvijek na noćnoplavom heroju: mono,
 * kose crte, trenutna stranica svijetla. Zadnja stavka je trenutna stranica.
 */
export default function Mrvice({ stavke, className = "" }: { stavke: Mrvica[]; className?: string }) {
  return (
    <nav aria-label="Mrvice" className={`mrvice mono ${className}`}>
      <ol>
        {stavke.map((s) => (
          <li key={s.naziv}>
            {s.href ? (
              <Link href={s.href} prefetch={false}>
                {s.naziv}
              </Link>
            ) : (
              <span aria-current="page">{s.naziv}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
