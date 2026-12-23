import { plannerHref } from "../runtime/routes";
import "../styles/retirement.css";

const tools = [
  ["freedom", "FIRE", "Estimate when you could retire"],
  ["bucket-plan", "Buckets", "Plan spending, reserves and growth"],
  [
    "survival",
    "Savings lifespan",
    "Check how long your retirement savings could last",
  ],
] as const;
type Tool = (typeof tools)[number][0];

export function RetirementNavigation({ current }: { current: Tool }) {
  return (
    <nav className="retirement-nav" aria-label="Retirement planners">
      {tools.map(([route, label, title]) => (
        <a
          key={route}
          href={plannerHref(route)}
          title={title}
          aria-current={current === route ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

function Coins({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(0 ${-6 * i})`}>
          <path
            d="M-20 0v6a20 5 0 0 0 40 0V0"
            fill="url(#ret-gold)"
            stroke="#b98028"
          />
          <ellipse rx="20" ry="5" fill="#ffe798" stroke="#d8a041" />
          <ellipse rx="15" ry="3" fill="#edbe56" />
        </g>
      ))}
    </g>
  );
}

function Buckets() {
  return (
    <>
      {["#61bf97", "#f4b750", "#aa91e8"].map((color, i) => (
        <g key={color} transform={`translate(${70 + 80 * i} ${66 - 12 * i})`}>
          <path d="M-31 0C-31-53 31-53 31 0" stroke="#d4dec2" strokeWidth="4" />
          <path d="M-37 0L-29 59Q0 70 29 59L37 0" fill={color} />
          <path d="M-37 0L-29 59Q0 70 29 59L37 0" fill="url(#ret-gloss)" />
          <ellipse
            rx="37"
            ry="10"
            fill="#29463f"
            stroke={color}
            strokeWidth="4"
          />
          <Coins x={0} y={-4} count={i + 1} />
          <path d="M-36 1Q0 19 36 1" stroke={color} strokeWidth="5" />
          <circle cy="34" r="16" fill="#fff9dd" />
          <path
            d={
              [
                "M-8 29H8V41H-8ZM-8 33H8M-4 27V30M4 27V30",
                "M0 25L8 29V34Q8 39 0 44Q-8 39-8 34V29Z M-3 34H3M0 31V37",
                "M-9 40L-2 33L2 36L9 28M3 28H9V34",
              ][i]
            }
            stroke="#325145"
            strokeWidth="2"
          />
        </g>
      ))}
    </>
  );
}

function Summit() {
  return (
    <>
      <circle cx="113" cy="64" r="36" fill="url(#ret-gold)" />
      <path d="M25 125L95 61L163 125Z" fill="#8cbda4" />
      <path d="M65 125L163 38L248 125Z" fill="#477d65" />
      <path d="M163 38L248 125H144L173 90L152 73Z" fill="#285343" />
      <path d="M126 71L163 38L199 75L173 64L166 78L149 63Z" fill="#fff9dc" />
      <path d="M163 39V5" stroke="#ddb161" strokeWidth="4" />
      <path
        d="M165 5Q178 0 190 7T216 8L208 18L216 29Q199 34 187 27T165 25Z"
        fill="#b5ed6e"
      />
      <path
        d="M96 125Q156 112 135 103T149 79"
        stroke="#fff8d9"
        strokeWidth="3"
        strokeDasharray="4 6"
      />
      <Coins x={218} y={118} count={6} />
      <Coins x={247} y={125} count={3} />
    </>
  );
}

function Hourglass() {
  return (
    <>
      <g transform="rotate(7 150 71)">
        <path
          d="M105 19Q105 54 140 71Q105 89 105 122H195Q195 89 160 71Q195 54 195 19Z"
          fill="#d9efdf"
          stroke="#fffae3"
          strokeWidth="4"
        />
        <path
          d="M117 41H183Q177 54 150 70Q123 54 117 41ZM109 119Q150 84 191 119Z"
          fill="url(#ret-gold)"
        />
        <path
          d="M150 68V105"
          stroke="#e3a93b"
          strokeWidth="3"
          strokeDasharray="3 4"
        />
        <path d="M100 22V120M200 22V120" stroke="#80ad90" strokeWidth="6" />
        {[10, 120].map((y) => (
          <g key={y}>
            <rect x="89" y={y} width="122" height="14" rx="6" fill="#366855" />
            <rect x="89" y={y} width="122" height="7" rx="3" fill="#91c999" />
          </g>
        ))}
      </g>
      <Coins x={80} y={118} count={6} />
      <Coins x={214} y={127} count={3} />
    </>
  );
}

export function RetirementArtwork({ current }: { current: Tool }) {
  return (
    <svg
      aria-hidden="true"
      className="retirement-art"
      viewBox="0 0 300 150"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="ret-gold">
          <stop stopColor="#d79331" />
          <stop offset=".37" stopColor="#ffe699" />
          <stop offset="1" stopColor="#e7a43c" />
        </linearGradient>
        <linearGradient id="ret-gloss">
          <stop />
          <stop offset=".28" stopColor="white" stopOpacity=".36" />
          <stop offset=".6" stopOpacity="0" />
          <stop offset="1" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="132" rx="119" ry="9" fill="#274335" opacity=".22" />
      {current === "freedom" ? (
        <Summit />
      ) : current === "bucket-plan" ? (
        <Buckets />
      ) : (
        <Hourglass />
      )}
      <path
        d="M58 27v12m-6-6h12M258 70v10m-5-5h10"
        stroke="#ffd272"
        strokeWidth="3"
      />
    </svg>
  );
}
