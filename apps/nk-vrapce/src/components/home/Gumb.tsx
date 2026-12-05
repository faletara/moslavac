import { Button } from "@ui-sdk/react/button";

interface GumbProps {
  href: string;
  children: React.ReactNode;
  /** Prozirni gumb s plavim obrubom, uz žuti kao drugi izbor. */
  obrub?: boolean;
}

/** Žuti gumb koji vodi negdje: UI SDK Button iscrtan kao poveznica. */
export default function Gumb({ href, children, obrub }: GumbProps) {
  return (
    <Button
      render={<a href={href} />}
      className={
        obrub
          ? "gumb bg-transparent shadow-[inset_0_0_0_2px_var(--color-plava)]"
          : "gumb"
      }
    >
      {children}
    </Button>
  );
}
