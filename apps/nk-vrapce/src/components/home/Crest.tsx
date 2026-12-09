import Image from "next/image";
import { getCometImageUrl } from "@/lib/hns/imageUrl";
import type { Team } from "@/types/hns";

interface CrestProps {
  team: Team | null;
  ourTeamId: number;
  size: number;
  className?: string;
  /** Grb iznad pregiba (heroj utakmice): preload u <head>, bez lazy učitavanja. */
  priority?: boolean;
  /** Kad CSS mijenja veličinu grba po ekranu, `sizes` kojim browser bira širinu iz srcseta. */
  sizes?: string;
}

/**
 * Grb kluba uz ime, pa je slika ukrasna (`alt=""`). Naš grb je lokalni WebP
 * (128 ili 336 px, po veličini prikaza); ostali dolaze s HNS-a kroz `/api/images`.
 */
export default function Crest({
  team,
  ourTeamId,
  size,
  className,
  priority = false,
  sizes = `${size}px`,
}: CrestProps) {
  const src =
    team?.id === ourTeamId
      ? size > 48
        ? "/grb-336.webp"
        : "/grb-128.webp"
      : team?.picture
        ? getCometImageUrl(team.picture, { transparent: true })
        : null;

  if (!src) {
    return <span aria-hidden style={{ width: size, height: size }} className={className} />;
  }

  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      sizes={sizes}
      preload={priority}
      className={`object-contain ${className ?? ""}`}
    />
  );
}
