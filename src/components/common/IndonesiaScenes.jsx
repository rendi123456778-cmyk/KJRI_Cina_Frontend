// Ilustrasi alam dan budaya Indonesia (SVG buatan sendiri, tanpa unduhan gambar)

// Titik [bujur, lintang] yang disederhanakan
const islands = [
  [[95.3,5.6],[98,4.4],[100.4,2.2],[103.8,0],[106,-3],[105.8,-5.8],[104.5,-5.5],[102,-3.8],[100,-1],[98.8,1.7],[97,3]],
  [[105.2,-6.8],[106,-5.9],[108.5,-6.7],[110.9,-6.4],[112.6,-6.9],[114.4,-7.8],[114.4,-8.7],[111,-8.3],[108,-7.8],[106.4,-7.4]],
  [[109,1.2],[110,-1.2],[110.2,-2.9],[114.5,-3.5],[116,-3.8],[117.6,-0.6],[119,1],[117.6,2.2],[117.4,4.2],[115.5,4],[113,1.4],[111,1]],
  [[119.4,-5.6],[119,-3],[119.9,0.8],[121,1.3],[125,1.7],[123.5,0.4],[120.3,0.4],[121.5,-1],[123.4,-0.9],[121.8,-2],[123,-4],[122.4,-5.4],[121,-2.8],[120.4,-5.5]],
  [[131,-1.4],[132.5,-0.4],[134,-0.9],[135.5,-3.3],[138,-1.6],[141,-2.6],[141,-9.1],[139,-8.1],[138,-5.5],[135,-4.4],[132.8,-4],[133.5,-2.6],[132,-2.2]],
  [[114.5,-8.1],[115.7,-8.4],[115.2,-8.8]],
  [[116,-8.4],[119,-8.3],[119,-8.8],[116.1,-8.9]],
  [[119.9,-8.5],[123,-8.2],[122.5,-8.8],[120,-8.8]],
  [[123.5,-10.3],[125.1,-9],[127.3,-8.4],[125,-9.5]],
  [[119,-9.4],[120.8,-10],[119.5,-9.8]],
  [[127.5,2],[128.7,1.4],[127.9,0.8],[128.4,-0.6],[127.6,0.4]],
  [[128,-3],[130.8,-3.4],[128.1,-3.5]],
];
const x = (lon) => (lon - 94) * 33;
const y = (lat) => 260 + (7 - lat) * 33;
const cities = [
  ["Medan", 98.7, 3.6], ["Jakarta", 106.8, -6.2], ["Pontianak", 109.3, 0],
  ["Denpasar", 115.2, -8.65], ["Makassar", 119.4, -5.1], ["Manado", 124.8, 1.5],
  ["Raja Ampat", 130.8, -0.5], ["Jayapura", 140.7, -2.5],
];

function Scene({ children, label, fit = "xMidYMid slice" }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio={fit} className="h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

const Sky = ({ id, from, to }) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill={`url(#${id})`} />
  </>
);

const Clouds = () => (
  <g className="drift" fill="#fff" opacity="0.55">
    {[[180, 140], [700, 90], [1250, 180]].map(([cx, cy]) => (
      <g key={cx}>
        <ellipse cx={cx} cy={cy} rx="110" ry="28" />
        <ellipse cx={cx + 40} cy={cy - 20} rx="62" ry="32" />
      </g>
    ))}
  </g>
);

const Waves = ({ top, colors }) => (
  <>
    {colors.map((color, i) => (
      <path
        key={color}
        className={i % 2 ? "wave wave-reverse" : "wave"}
        fill={color}
        d={`M-200 ${top + i * 70} q100 -30 200 0 ${"t200 0 ".repeat(9)}V900 H-200 Z`}
      />
    ))}
  </>
);

function MapScene() {
  return (
    <Scene label="Peta Indonesia" fit="xMidYMid meet">
      <g className="map-drift">
        {islands.map((points) => (
          <polygon
            key={points[0].join()}
            className="island"
            points={points.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join(" ")}
          />
        ))}
        <path className="route" fill="none" stroke="#fde68a" strokeWidth="3"
          d={cities.map(([, lon, lat], i) => `${i ? "L" : "M"}${x(lon)} ${y(lat)}`).join(" ")} />
        {cities.map(([name, lon, lat], i) => (
          <g key={name} className="pin" transform={`translate(${x(lon)} ${y(lat)})`}>
            <circle className="ping" r="10" fill="#fbbf24" style={{ animationDelay: `${i * 0.3}s` }} />
            <circle r="9" fill="#fbbf24" stroke="#fff" strokeWidth="3" />
            <text y="-22" textAnchor="middle" fontSize="24" fontWeight="700" fill="#fff">{name}</text>
          </g>
        ))}
      </g>
    </Scene>
  );
}

function BaliScene() {
  return (
    <Scene label="Pura di Bali saat senja">
      <Sky id="sky-bali" from="#4c1d95" to="#fb923c" />
      <circle className="glow" cx="800" cy="470" r="150" fill="#fde68a" />
      <Clouds />
      <path fill="#7c2d5e" d="M0 620 L330 360 L560 560 L760 450 L1000 640 H0Z" />
      <Waves top={610} colors={["#9a3f6b", "#5b2a63", "#2e1a4d"]} />
      <g fill="#1e1033">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const half = 55 + i * 18;
          const base = 360 + i * 52;
          return <path key={i} d={`M${1200 - half} ${base} Q1200 ${base - 22} 1200 ${base - 55} Q1200 ${base - 22} ${1200 + half} ${base}Z`} />;
        })}
        <rect x="1178" y="330" width="44" height="420" />
        <path d="M1000 900 V720 h90 v-40 h220 v40 h90 v180Z" />
      </g>
    </Scene>
  );
}

function RajaAmpatScene() {
  return (
    <Scene label="Gugusan pulau karst Raja Ampat">
      <Sky id="sky-raja" from="#0284c7" to="#bae6fd" />
      <circle className="glow" cx="1300" cy="180" r="85" fill="#fef9c3" />
      <Clouds />
      <rect y="470" width="1600" height="430" fill="#06b6d4" />
      {[[170, 560, 1.1], [470, 520, 0.7], [800, 620, 1.35], [1130, 530, 0.8], [1420, 640, 1.2]].map(([cx, cy, s]) => (
        <g key={cx} transform={`translate(${cx} ${cy}) scale(${s})`}>
          <ellipse cy="8" rx="170" ry="30" fill="#67e8f9" />
          <path fill="#166534" d="M-140 0 C-130 -90 -80 -150 -35 -120 C-5 -200 70 -170 80 -90 C120 -110 150 -50 140 0Z" />
          <path fill="#22c55e" opacity="0.55" d="M-100 -30 C-80 -100 -50 -120 -30 -90 C0 -150 50 -130 50 -80Z" />
        </g>
      ))}
      <Waves top={730} colors={["#0891b2aa", "#0e7490cc", "#155e75"]} />
      <g className="sail" transform="translate(0 700)">
        <path d="M300 0 h150 l-28 34 h-96Z" fill="#7c2d12" />
        <path d="M372 -105 v100 h-68Z" fill="#fff" />
      </g>
    </Scene>
  );
}

function BromoScene() {
  return (
    <Scene label="Matahari terbit di Gunung Bromo">
      <Sky id="sky-bromo" from="#1e3a8a" to="#fdba74" />
      <circle className="glow" cx="520" cy="430" r="110" fill="#fef08a" />
      <path fill="#64748b" d="M650 700 L1050 230 L1450 700Z" />
      <path fill="#475569" d="M180 740 L470 420 Q540 450 610 420 L900 740Z" />
      <g className="drift" fill="#e2e8f0">
        <circle cx="540" cy="380" r="30" opacity="0.8" />
        <circle cx="580" cy="330" r="44" opacity="0.6" />
        <circle cx="640" cy="280" r="56" opacity="0.4" />
      </g>
      <Waves top={660} colors={["#cbd5e1aa", "#78716c", "#44403c"]} />
    </Scene>
  );
}

function BorobudurScene() {
  return (
    <Scene label="Candi Borobudur">
      <Sky id="sky-boro" from="#0f766e" to="#fde68a" />
      <circle className="glow" cx="800" cy="300" r="130" fill="#fef3c7" />
      <Clouds />
      <path fill="#14532d" d="M0 640 Q300 480 620 640 T1200 620 T1600 600 V900 H0Z" />
      <g fill="#292524">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={420 + i * 70} y={720 - i * 70} width={760 - i * 140} height="72" />
            {Array.from({ length: 9 - i * 2 }, (_, n) => (
              <path key={n} d={`M${455 + i * 70 + n * 82} ${722 - i * 70} q0 -46 22 -52 q22 6 22 52Z`} />
            ))}
          </g>
        ))}
        <path d="M730 442 q0 -100 70 -112 q70 12 70 112Z" />
        <rect x="793" y="270" width="14" height="70" />
      </g>
      <Waves top={790} colors={["#166534", "#14532d"]} />
    </Scene>
  );
}

export const slides = [
  { id: "peta", name: "Nusantara", Scene: MapScene, color: "#0c4a6e" },
  { id: "bali", name: "Bali", Scene: BaliScene, color: "#4c1d95" },
  { id: "raja-ampat", name: "Raja Ampat", Scene: RajaAmpatScene, color: "#0284c7" },
  { id: "bromo", name: "Bromo", Scene: BromoScene, color: "#1e3a8a" },
  { id: "borobudur", name: "Borobudur", Scene: BorobudurScene, color: "#0f766e" },
];
