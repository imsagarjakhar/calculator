const motifs = {
  budget: (
    <>
      <path d="M7 19 37 7l4 12" fill="currentColor" fillOpacity=".32" />
      <rect
        x="5"
        y="17"
        width="44"
        height="31"
        rx="6"
        fill="currentColor"
        fillOpacity=".12"
      />
      <path
        d="M49 27H39a6 6 0 0 0 0 12h10q3 0 3-3v-6q0-3-3-3Z"
        fill="var(--studio-surface)"
      />
      <path d="M39 33h1M13 24h12" />
    </>
  ),
  loan: (
    <>
      <path
        d="M10 24 28 9l18 15v23H10Z"
        fill="currentColor"
        fillOpacity=".13"
      />
      <path d="M4 26 28 6l24 20M17 47V32h10v15" />
      <circle cx="41" cy="38" r="12" fill="var(--studio-surface)" />
      <path d="m36 43 10-10m-9 1v.5m8 7v.5" />
    </>
  ),
  growth: (
    <>
      <circle cx="25" cy="30" r="21" fill="currentColor" fillOpacity=".11" />
      <circle cx="25" cy="30" r="13" />
      <circle cx="25" cy="30" r="4" fill="currentColor" />
      <path
        d="M25 30 47 8M36 19l1-8 9-8 1 6 6 1-9 9Z"
        fill="var(--studio-surface)"
      />
    </>
  ),
  retirement: (
    <>
      <path
        d="M12 33a16 16 0 1 1 32 0Z"
        fill="currentColor"
        fillOpacity=".19"
      />
      <path d="M3 33h50M10 40h36M18 47h20M28 5v6M9 12l4 5m30 0 4-5M3 24l4 2m42 0 4-2" />
    </>
  ),
  custom: (
    <>
      <rect
        x="6"
        y="10"
        width="44"
        height="39"
        rx="6"
        fill="currentColor"
        fillOpacity=".1"
      />
      <path d="M16 5v10m24-10v10M6 21h44M18 34l7 6 13-13" />
    </>
  ),
  calculator: (
    <>
      <rect
        x="10"
        y="4"
        width="36"
        height="48"
        rx="5"
        fill="currentColor"
        fillOpacity=".1"
      />
      <rect x="16" y="10" width="24" height="10" rx="1.5" />
      <path d="M17 28h3m6 0h3m7 0h3M17 36h3m6 0h3m-12 8h3m6 0h3m8-8v8" />
    </>
  ),
  exchange: (
    <>
      <path d="M6 14h43l-8-8m8 36H6l8 8" />
      <circle cx="28" cy="28" r="17" fill="var(--studio-surface)" />
      <path d="M22 20h13m-13 5h13M25 20c9 0 9 10-2 10l8 7" />
    </>
  ),
  notes: (
    <>
      <rect
        x="12"
        y="6"
        width="35"
        height="44"
        rx="4"
        fill="currentColor"
        fillOpacity=".1"
      />
      <path d="M8 16h8M8 28h8M8 40h8M23 18h15M23 26h15M23 34h9" />
    </>
  ),
};

export function BannerArt({
  kind,
  className = "banner-art",
}: {
  kind: keyof typeof motifs;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 56 56"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {motifs[kind]}
    </svg>
  );
}
