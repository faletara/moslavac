/** Male ukrasne ikone match centra; značenje uvijek nosi tekst uz njih. */

export function Lopta({ className = "ikona" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      aria-hidden
      focusable="false"
    >
      <circle
        cx="10"
        cy="10"
        r="8.6"
        fill="#fff"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M10 6.2l3.1 2.3-1.2 3.6H8.1L6.9 8.5z" fill="currentColor" />
      <path
        d="M10 1.6v4.6M13.1 8.5l4.3-1.4M11.9 12.1l2.7 3.7M8.1 12.1l-2.7 3.7M6.9 8.5L2.6 7.1"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="none"
      />
    </svg>
  );
}

export function Karton({ boja }: { boja: "zuti" | "crveni" }) {
  return <i className={`karton karton--${boja}`} aria-hidden />;
}

export function Izmjena({ className = "ikona" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      aria-hidden
      focusable="false"
    >
      <path
        d="M6 15V4M2.5 7.5L6 4l3.5 3.5"
        stroke="var(--kralj)"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M14 5v11M10.5 12.5L14 16l3.5-3.5"
        stroke="var(--siva)"
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}

export function Promasaj({ className = "ikona" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      aria-hidden
      focusable="false"
    >
      <circle
        cx="10"
        cy="10"
        r="8.6"
        fill="#fff"
        stroke="var(--siva)"
        strokeWidth="1.4"
      />
      <path
        d="M6.5 6.5l7 7M13.5 6.5l-7 7"
        stroke="var(--crvena)"
        strokeWidth="2"
      />
    </svg>
  );
}

export function Kalendar({ className = "ikona" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" aria-hidden focusable="false">
      <rect x="2.5" y="4" width="15" height="13.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 8.5h15M6.5 2v4M13.5 2v4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Pribadaca({ className = "ikona" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      aria-hidden
      focusable="false"
    >
      <path
        d="M10 18.5s6-5.6 6-10.1A6 6 0 0 0 4 8.4c0 4.5 6 10.1 6 10.1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="10" cy="8.4" r="2.2" fill="currentColor" />
    </svg>
  );
}
