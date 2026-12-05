import Image from "next/image";
import { getCometImageUrl } from "@/lib/hns/imageUrl";
import type { Team } from "@/types/hns";

interface CrestProps {
  team: Team | null;
  ourTeamId: number;
  size: number;
  className?: string;
}

/**
 * Grb kluba uz ime, pa je slika ukrasna (`alt=""`). Naš grb je lokalna HD
 * verzija; ostali dolaze s HNS-a kroz `/api/images`.
 */
export default function Crest({ team, ourTeamId, size, className }: CrestProps) {
  const src =
    team?.id === ourTeamId
      ? "/grb-hd.png"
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
      sizes={`${size}px`}
      className={`object-contain ${className ?? ""}`}
    />
  );
}
