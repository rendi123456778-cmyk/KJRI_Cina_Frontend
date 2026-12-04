import { useState } from "react";

const positions = {
  Beijing: { left: "62%", top: "24%" },
  Shanghai: { left: "73%", top: "48%" },
  Guangzhou: { left: "62%", top: "71%" },
  Shenzhen: { left: "66%", top: "77%" },
  Chengdu: { left: "44%", top: "57%" },
};

export default function ChinaMapIllustration({
  cities = [],
  interactive = false,
  className = "",
}) {
  const [selectedCity, setSelectedCity] = useState(null);
  const visibleCities = cities.filter((city) => city.wni_count > 0).slice(0, 5);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${className}`}
    >
      <svg
        viewBox="0 0 560 340"
        className="h-full min-h-56 w-full"
        role="img"
        aria-label="Ilustrasi agregasi jumlah WNI per kota di China"
      >
        <defs>
          <pattern
            id="map-grid"
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="#0b2b62"
              strokeOpacity=".07"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="560" height="340" fill="#f8fafc" />
        <rect width="560" height="340" fill="url(#map-grid)" />
        <path
          d="M74 102 99 77 131 82 151 61 181 69 201 51 230 62 250 49 276 58 297 49 318 64 346 63 363 80 388 76 405 92 433 94 446 111 467 117 478 136 464 153 477 171 466 187 443 189 433 207 414 213 401 234 375 229 356 242 330 236 313 219 287 226 267 212 244 218 222 204 198 210 183 194 157 190 146 171 122 167 118 148 94 142 91 124 70 118Z"
          fill="#e2e8f0"
          stroke="#94a3b8"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M165 162 C220 125 272 145 327 116 S390 130 424 151 M219 194 C280 201 318 170 356 152"
          fill="none"
          stroke="#94a3b8"
          strokeDasharray="5 8"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>

      {visibleCities.map((city, index) => {
        const position = positions[city.name] || {
          left: `${35 + (index % 3) * 14}%`,
          top: `${32 + (index % 3) * 18}%`,
        };
        return (
          <button
            key={city.id}
            type="button"
            onClick={() => interactive && setSelectedCity(city)}
            aria-label={`${city.name}, ${city.wni_count} WNI`}
            style={position}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border border-white px-2 py-1 text-[10px] font-semibold shadow-md transition hover:scale-105 ${selectedCity?.id === city.id ? "bg-[#081f47] text-white" : "bg-[#0b2b62] text-white"}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-blue-200" />
            <span>{city.name}</span>
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[#0b2b62]">
              {city.wni_count}
            </span>
          </button>
        );
      })}

      {interactive && selectedCity && (
        <div className="absolute bottom-3 left-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-sm">
          <span className="font-semibold text-slate-900">
            {selectedCity.name}
          </span>
          <span className="ml-2 text-slate-600">
            {selectedCity.wni_count} WNI terdaftar
          </span>
        </div>
      )}
      {!interactive && (
        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] text-slate-600">
          Agregasi kota · tanpa pin rumah
        </span>
      )}
    </div>
  );
}
