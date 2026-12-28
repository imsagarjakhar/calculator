import { useId } from "react";

const skies = {
  cover: ["#314081", "#eb8790", "#ffce79", "#745486", "#343468", "#141f41"],
  road: ["#e76554", "#ffac61", "#ffe39c", "#e06a4b", "#90374b", "#381e3e"],
  photos: ["#128291", "#64ccc5", "#ffefb1", "#50a5a1", "#226682", "#103555"],
  hike: ["#4e3d91", "#f27f84", "#ffdc84", "#aa5480", "#523b79", "#211c49"],
  signs: ["#3e95c8", "#8ae5df", "#fff0b7", "#4dadaa", "#186075", "#113449"],
  gift: ["#944d89", "#f68780", "#ffe59b", "#c95965", "#8e365c", "#401e46"],
  sail: ["#18326c", "#3678ac", "#f6ac92", "#64649c", "#353e76", "#111f48"],
  camp: ["#0b1746", "#324794", "#ed839a", "#583a83", "#2b2362", "#120f35"],
  balloon: ["#4776b6", "#fc9a89", "#ffe596", "#b96078", "#713c72", "#291e50"],
};
export type Scene = keyof typeof skies;

function Pines({
  x,
  y,
  size,
  color,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill={color}>
      {[1, 0.64, 0.82, 0.52, 0.36, 0.47, 0.28].map((s, i) => (
        <path
          key={i}
          transform={`translate(${i * 29} 0) scale(${s})`}
          d="M-3 20v-47l-39 7 21-24-13 2 23-33-16 7 17-30-9 4 14-32-7 4 12-45 12 45-7-4 14 32-9-4 18 30-16-7 23 33-13-2 20 24-39-7v47Z"
        />
      ))}
    </g>
  );
}

function Travelers({ night = false }: { night?: boolean }) {
  return (
    <g fill="#171938" stroke="#171938" strokeLinecap="round">
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i * 53} 0) scale(${i ? 0.87 : 1})`}>
          <path
            d="M-11 0l5-50h13l9 50M-7 -79l-18 30m36-30 17 24"
            fill="none"
            strokeWidth="10"
          />
          <path
            d="M-20-50l5-32q15-13 30 0l5 32Z"
            fill={i ? "#f96847" : "#ffbf54"}
            strokeWidth="4"
          />
          <circle cy="-99" r="13" />
          <path
            d="M-18-101h31q-1-19-24-10Z"
            fill={i ? "#ffaf49" : "#ef6952"}
            strokeWidth="3"
          />
          {!night && (
            <rect
              x="-12"
              y="-81"
              width="24"
              height="28"
              rx="7"
              fill="#3c516c"
              strokeWidth="4"
            />
          )}
          <path d="M-14-1h9m17 0h10" strokeWidth="7" />
        </g>
      ))}
    </g>
  );
}

function Snapshot({
  x,
  y,
  angle,
  sky,
}: {
  x: number;
  y: number;
  angle: number;
  sky: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect
        x="-77"
        y="-82"
        width="160"
        height="184"
        rx="4"
        fill="#142844"
        opacity=".3"
      />
      <rect x="-80" y="-92" width="160" height="184" rx="4" fill="#fff5dc" />
      <path fill={sky} d="M-70-82H70V56H-70z" />
      <circle cx="29" cy="-43" r="25" fill="#fff5bf" />
      <path fill="#744979" d="M-70 0l45-55L32 8l38-28v76H-70Z" />
      <path fill="#25385a" d="M-70-11Q0 36 70 3v53H-70Z" />
      <g transform="translate(-17 51) scale(.69)">
        <Travelers />
      </g>
      <path fill="#d45848" d="M0 82l-10-10a6 6 0 0 1 10-6 6 6 0 0 1 10 6Z" />
    </g>
  );
}

function Subject({ scene }: { scene: Scene }) {
  switch (scene) {
    case "cover":
      return null;
    case "road":
      return (
        <g>
          <path d="M0 283L800 270v44L0 330Z" fill="#473047" />
          <path
            d="M0 310L800 292"
            stroke="#ffd387"
            strokeDasharray="65 40"
            strokeWidth="4"
            className="book-road"
          />
          <g
            className="book-van"
            stroke="#381e3e"
            strokeWidth="6"
            strokeLinejoin="round"
          >
            <path
              fill="#ff9f28"
              d="M259 256v-91q0-22 21-22h194q22 0 31 15l36 55v43q0 14-16 14H277q-18 0-18-14Z"
            />
            <path
              fill="#fff0cf"
              d="M259 222v-59q0-20 24-20h191q22 0 31 15l36 55-82 9-18 13H259Z"
            />
            <path
              fill="#30516a"
              d="M278 164h63v45h-63zm80 0h65v45h-65zm101 0h33l29 45h-62z"
            />
            <path
              d="M310 164l-25 45m110-45-25 45m111-45-16 29"
              stroke="#67929c"
              strokeWidth="8"
            />
            <path d="M301 143v-12h140v12m15 73v49M264 245h15m246-15h16" />
            <rect
              x="304"
              y="108"
              width="76"
              height="24"
              rx="6"
              fill="#41a6a2"
            />
            <rect x="381" y="96" width="53" height="36" rx="6" fill="#ef6045" />
            {[322, 485].map((x) => (
              <g key={x}>
                <circle cx={x} cy="266" r="28" fill="#241c36" />
                <circle cx={x} cy="266" r="15" fill="#fff2cc" />
              </g>
            ))}
          </g>
        </g>
      );
    case "photos":
      return (
        <g className="book-float">
          <Snapshot x={286} y={156} angle={-15} sky="#ee8982" />
          <Snapshot x={513} y={149} angle={15} sky="#a786dc" />
          <Snapshot x={400} y={174} angle={-3} sky="#ffae51" />
        </g>
      );
    case "hike":
      return (
        <g>
          <path
            d="M112 340l121-48 55-38 60-5 18-12 90 7 32 15-38 13 20 40 72 28Z"
            fill="#211c49"
          />
          <path d="M293 254l72-20 91 7 32 18-54-9-70-7Z" fill="#fc976a" />
          <g transform="translate(357 241) scale(1.23)">
            <Travelers />
          </g>
          <path d="M323 252l16-89" stroke="#211c49" strokeWidth="4" />
        </g>
      );
    case "signs":
      return (
        <g stroke="#273248" strokeWidth="5" strokeLinejoin="round">
          <path d="M390 324V54h20v270" fill="#ae6044" />
          {["NOW", "IN 5 YEARS", "LATER"].map((label, i) => (
            <g
              key={label}
              transform={`translate(400 ${92 + i * 64}) rotate(${i === 1 ? 4 : -4})`}
            >
              <path
                transform={i === 1 ? "scale(-1 1)" : undefined}
                d="M-106-27H96l33 27-33 27h-202Z"
                fill={["#ffc657", "#f67a58", "#fcdf9d"][i]}
              />
              <text
                textAnchor="middle"
                y="9"
                stroke="none"
                fill="#22243e"
                fontFamily="Segoe UI, sans-serif"
                fontWeight="900"
                fontSize="27"
              >
                {label}
              </text>
            </g>
          ))}
        </g>
      );
    case "gift":
      return (
        <g transform="translate(400 193) rotate(-7)">
          <path d="M-89-20H89V94H-89Z" fill="#f65b48" />
          <path d="M-89-21H89V8L-89-5Z" fill="#c9384a" />
          <path d="M-16-20h32V94h-32Z" fill="#ffd566" />
          <g className="book-float">
            <path
              d="M0-42C-116-148-102-22 0-42 126-52 46-142 0-42Z"
              fill="none"
              stroke="#ffda65"
              strokeWidth="16"
            />
            <rect
              x="-101"
              y="-51"
              width="202"
              height="42"
              rx="4"
              fill="#ff8253"
            />
            <path d="M-16-51h32v42h-32Z" fill="#ffe185" />
          </g>
        </g>
      );
    case "sail":
      return (
        <g className="book-bob">
          <path d="M283 236h234l-46 38H316Z" fill="#111f48" />
          <path d="M286 239h226l-12 11H297Z" fill="#ee6550" />
          <path d="M407 240V55" stroke="#172547" strokeWidth="6" />
          <path d="M399 75L295 224h104Z" fill="#ffb24e" />
          <path d="M418 91q77 65 89 133h-89Z" fill="#ffebc0" />
          <path d="M407 56l-55 10 55 14Z" fill="#ff7251" />
        </g>
      );
    case "camp":
      return (
        <g>
          <path d="M0 300Q400 245 800 300v40H0Z" fill="#120f35" />
          <path d="M200 285l99-151 100 151Z" fill="#e35a49" />
          <path d="M299 134l-25 151h125Z" fill="#ffba54" />
          <path d="M299 134l-4 151h59Z" fill="#632449" />
          <g transform="translate(484 291) scale(.9)">
            <Travelers night />
          </g>
          <g className="book-fire">
            <path
              d="M419 295Q380 286 401 244L408 262Q426 239 417 215Q475 289 419 295"
              fill="#fc6339"
            />
            <path d="M419 296Q398 289 419 252Q442 286 419 296" fill="#ffe565" />
          </g>
          <path
            d="M391 300l55-7m-55 0 55 7"
            stroke="#592841"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>
      );
    case "balloon":
      return (
        <g className="book-float">
          <path
            d="M375 206l12 40h26l12-40Z"
            fill="none"
            stroke="#492945"
            strokeWidth="4"
          />
          <path d="M375 215C195 5 605 5 425 215Z" fill="#fa5748" />
          <path d="M383 215C254 5 546 5 417 215Z" fill="#ffcf61" />
          <path d="M394 215C339 5 461 5 406 215Z" fill="#ff7953" />
          <path d="M380 242h40l-5 25h-30Z" fill="#632f49" />
        </g>
      );
  }
}

export function BookScene({ scene }: { scene: Scene }) {
  const id = useId();
  const [top, mid, light, far, near, ink] = skies[scene];
  const night = scene === "camp" || scene === "sail";
  const sun = scene === "cover" ? 464 : scene === "hike" ? 395 : 590;
  return (
    <svg
      className="book-art"
      viewBox="0 0 800 340"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset=".39" stopColor={mid} />
          <stop offset=".63" stopColor={light} />
          <stop offset="1" stopColor={near} />
        </linearGradient>
      </defs>
      <path d="M0 0H800V340H0Z" fill={`url(#${id})`} />
      <g className="book-sun" fill={night ? "#e6f7ff" : "#fff6b0"}>
        <circle
          cx={sun}
          cy={night ? 78 : 139}
          r={night ? 31 : 98}
          opacity=".15"
        />
        <circle cx={sun} cy={night ? 78 : 139} r={night ? 22 : 76} />
      </g>
      {night &&
        Array.from({ length: 42 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 159) % 800}
            cy={(i * i * 43) % 144}
            r={i % 3 === 0 ? 1.7 : 1}
            fill="#fff6da"
          />
        ))}
      <g className="book-cloud" fill="#fff7d5" opacity={night ? 0.15 : 0.45}>
        <path d="M-60 93l144-10 44-18 73 4 60 14 78 4-142 8ZM413 112l96-9 25-7 45 4 129 7-99 3-93-1Z" />
        <path d="M554 59l105-15 39 3 72-9 91 14Z" />
      </g>
      <path
        fill={far}
        d="M0 112l90 59 108-84 45 46 22-12 82 65 49-31 54 34 147-99 67 60 35-25 101 52v50H0Z"
      />
      <path
        fill={light}
        opacity=".75"
        d="M143 130l55-43 45 46-40-27 4 18-20-13-21 19 6-14ZM520 142l77-52 67 60-58-36 7 17-28-24-26 29 6-15Z"
      />
      <path
        fill={near}
        d="M0 100l69 27 36 37 52-6 52 25 61-15 120 50H0ZM800 76l-70 43-38 40-73 26-34-9-112 43h327Z"
      />
      <path
        fill={ink}
        opacity=".66"
        d="M0 156l88 19 78 31 92 5 57 19H0ZM800 126l-72 44-79 39-118 21h269Z"
      />
      <g stroke={light} strokeLinecap="round" className="book-ripples">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d={`M${160 + ((i * 131) % 470)} ${220 + i * 4}h${14 + (i % 5) * 10}`}
            strokeWidth={(i % 3) + 1}
          />
        ))}
      </g>
      <g
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="book-birds"
      >
        <path d="M226 66q10-1 15 8 3-10 15-13m-54-9q6-2 10 4 1-6 8-8m52 40q8-1 11 5 3-7 9-8" />
      </g>
      <path d="M0 197Q160 254 317 289L450 314 800 202V340H0Z" fill={ink} />
      <Pines x={13} y={288} size={1.51} color={ink} />
      <g transform="translate(800 0) scale(-1 1)">
        <Pines x={15} y={295} size={1.68} color={ink} />
      </g>
      <Subject scene={scene} />
    </svg>
  );
}
