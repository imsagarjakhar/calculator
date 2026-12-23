const motifs = {
  budget: (
    <>
      <path fill="#3f8068" d="M25 39 92 14l7 35H25z" />
      <rect x="20" y="35" width="97" height="58" rx="10" fill="#a3dcac" />
      <path
        d="M27 44h80v40H27z"
        stroke="#548e74"
        strokeDasharray="4 4"
        fill="none"
      />
      <rect x="83" y="51" width="41" height="24" rx="7" fill="#326959" />
      <circle cx="94" cy="63" r="4" fill="#ffdf87" />
    </>
  ),
  loan: (
    <>
      <path fill="#fff6dc" d="M30 46 72 15l41 31v46H30z" />
      <path
        stroke="#44856b"
        strokeWidth="10"
        strokeLinejoin="round"
        d="M19 52 72 11l52 41"
        fill="none"
      />
      <path fill="#629a87" d="M46 61h18v31H46zm32-8h19v17H78z" />
    </>
  ),
  custom: (
    <>
      <rect x="22" y="19" width="96" height="76" fill="#fff7dc" rx="10" />
      <path d="M22 39V29Q22 19 32 19h76q10 0 10 10v10" fill="#549679" />
      <path
        stroke="#bcebb5"
        strokeWidth="7"
        strokeLinecap="round"
        d="M44 12v14m50-14v14"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={36 + 22 * (i % 3)}
          y={49 + 20 * Math.floor(i / 3)}
          width="12"
          height="11"
          rx="2"
          fill="#86b59e"
        />
      ))}
    </>
  ),
  chart: (
    <>
      <path fill="#a4dbad" d="M25 90V64h20v26zm30 0V50h20v40zm30 0V32h20v58z" />
      <path
        stroke="#f9ce71"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 49 32-22 15 3 28-19m-15 0h15v15"
      />
    </>
  ),
  calculator: (
    <>
      <rect x="33" y="8" width="76" height="92" rx="10" fill="#477d69" />
      <rect x="40" y="11" width="69" height="84" rx="8" fill="#ceebc6" />
      <rect x="49" y="20" width="50" height="18" rx="4" fill="#396758" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          x={49 + 18 * (i % 3)}
          y={45 + 15 * Math.floor(i / 3)}
          width="13"
          height="10"
          rx="2"
          fill={i % 3 === 2 ? "#efba56" : "#76ad93"}
        />
      ))}
    </>
  ),
  exchange: (
    <>
      <circle
        cx="55"
        cy="53"
        r="31"
        fill="#a5dab6"
        stroke="#639a81"
        strokeWidth="4"
      />
      <path
        d="M32 15h72l-9-8m9 8-9 8M99 92H30l9-8m-9 8 9 8"
        fill="none"
        stroke="#74b697"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M46 40h20m-20 8h20M52 40q19 12-5 16l13 13"
        fill="none"
        stroke="#34604e"
        strokeWidth="4"
      />
    </>
  ),
  notes: (
    <>
      <rect
        x="29"
        y="17"
        width="74"
        height="80"
        rx="7"
        fill="#528e78"
        transform="rotate(-9 66 57)"
      />
      <rect x="42" y="10" width="72" height="84" rx="6" fill="#fff6db" />
      <path
        d="M54 29h46M54 42h46M54 55h28M54 68h25"
        stroke="#80a88b"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
};
export function BannerArt({ kind }: { kind: keyof typeof motifs }) {
  return (
    <svg aria-hidden="true" className="banner-art" viewBox="0 0 170 110">
      <ellipse cx="87" cy="97" rx="70" ry="6" fill="#132c36" opacity=".15" />
      {motifs[kind]}
      <g transform="translate(121 77)">
        <circle r="21" cy="3" fill="#ae772c" />
        <circle r="21" fill="#ffe29a" />
        <circle r="16" stroke="#dfac4e" strokeWidth="2" fill="#f8cb6a" />
        <path
          d="M-5 0h10M0-5V5"
          stroke="#ae772c"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <path d="m138 17 3 9 8 3-8 3-3 9-3-9-8-3 8-3z" fill="#ffdf87" />
    </svg>
  );
}
