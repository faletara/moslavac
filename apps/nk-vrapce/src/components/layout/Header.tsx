import Image from "next/image";
import Link from "next/link";
import MobileMenu from "./MobileMenu";
import { DESNA_NAVIGACIJA, GLAVNA_NAVIGACIJA } from "./nav";

/**
 * Plava traka s navigacijom i grb koji visi preko trake i fotke na heroju.
 * Zaglavlje nema visinu, pa fotka počinje odmah ispod trake.
 */
export default function Header() {
  return (
    <>
      <div className="bg-plava text-bijela">
        <div className="flex h-10 items-center justify-end gap-5 px-4 text-[13px] leading-none font-bold tracking-[.03em] uppercase tab:pr-(--rub) tab:pl-[150px] desk:pl-[168px]">
          <nav aria-label="Glavna" className="hidden gap-[22px] desk:flex">
            {GLAVNA_NAVIGACIJA.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-zuta">
                {link.label}
              </a>
            ))}
          </nav>
          <span className="flex items-center gap-[18px] tab:ml-auto tab:gap-[22px]">
            {DESNA_NAVIGACIJA.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-zuta">
                {link.label}
              </a>
            ))}
            <MobileMenu />
          </span>
        </div>
      </div>
      <header className="relative z-5 h-0">
        <Link
          href="/"
          className="absolute top-[-30px] left-3 size-[84px] rounded-full bg-bijela p-1 tab:top-[-32px] tab:left-10 tab:size-[116px]"
        >
          <Image
            src="/grb-hd.png"
            alt="NK Vrapče, početna"
            width={506}
            height={512}
            sizes="116px"
            preload
            className="size-full"
          />
        </Link>
      </header>
    </>
  );
}
