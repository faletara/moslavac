import Link from "next/link";
import { putanjaIgraca } from "@/lib/putanjaIgraca";

/**
 * Ime našeg igrača kao poveznica na profil; bez `personId` (ili za igrača
 * protivnika, kad pozivatelj ne preda id) ostaje običan tekst. Jedino mjesto
 * koje gradi poveznicu na igrača iz postava, tijeka, strijelaca i kartona.
 */
export default function ImeIgraca({
  personId,
  ime,
  className,
  children,
}: {
  personId: number | null | undefined;
  ime: string;
  className?: string;
  children?: React.ReactNode;
}) {
  if (personId == null || personId <= 0 || !ime.trim()) return <span className={className}>{children ?? ime}</span>;

  return (
    <Link href={putanjaIgraca({ personId, ime: ime.trim() })} className={className ? `ime-igraca ${className}` : "ime-igraca"} prefetch={false}>
      {children ?? ime}
    </Link>
  );
}
