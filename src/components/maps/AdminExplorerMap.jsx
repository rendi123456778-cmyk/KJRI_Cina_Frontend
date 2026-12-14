import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { divIcon } from "leaflet";
import { formatName } from "../../utils/formatName.js";
import { useLanguage } from "../../context/useLanguage.js";
import { Minus, Plus } from "lucide-react";

const CITY_ZOOM_LIMIT = 8;

function ZoomLevel({ onZoomChange }) {
  const map = useMapEvents({
    zoomend(event) {
      onZoomChange(event.target.getZoom());
    },
  });

  useEffect(() => onZoomChange(map.getZoom()), [map, onZoomChange]);
  return null;
}

function CityMarker({ city, selected, onSelect }) {
  const map = useMap();
  const { t } = useLanguage();
  const count = Number(city.wni_count) || 0;

  return (
    <Marker
      position={[Number(city.center_lat), Number(city.center_lng)]}
      icon={divIcon({
        className: "",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:42px;height:42px;border:3px solid #fff;border-radius:9999px;background:${selected ? "#0b2b62" : "#0d9488"};color:#fff;font-size:13px;font-weight:700;box-shadow:0 2px 8px #0f172a55">${count}</div>`,
        iconSize: [42, 42],
        iconAnchor: [21, 21],
        popupAnchor: [0, -21],
      })}
      eventHandlers={{
        click: () => {
          onSelect(city);
          map.flyTo(
            [Number(city.center_lat), Number(city.center_lng)],
            CITY_ZOOM_LIMIT + 1,
            { duration: 0.7 },
          );
        },
      }}
    >
      <Popup>
        <strong>{city.name}</strong>
        <br />
        {count} {t("dashboard.wniUnit")}
        <br />
        {t("map.zoomCityHint")}
      </Popup>
    </Marker>
  );
}

function HomePin({ pin, selected, onSelect }) {
  return (
    <CircleMarker
      center={[Number(pin.lat), Number(pin.lng)]}
      radius={selected ? 12 : 8}
      pathOptions={{
        color: "#ffffff",
        weight: selected ? 4 : 3,
        fillColor: selected ? "#0d9488" : "#0b2b62",
        fillOpacity: 1,
      }}
      eventHandlers={{ click: () => onSelect(pin) }}
    >
      <Popup>{formatName(pin.name) || "Pin rumah WNI"}</Popup>
    </CircleMarker>
  );
}

export default function AdminExplorerMap({
  cities = [],
  pins = [],
  selectedCityId,
  selectedPinId,
  onSelectCity,
  onSelectPin,
  onZoomChange,
  onMapReady,
}) {
  const map = useMap();
  useEffect(() => onMapReady?.(map), [map, onMapReady]);

  return (
    <>
      <ZoomLevel onZoomChange={onZoomChange} />
      <MapZoomButtons />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {map.getZoom() < CITY_ZOOM_LIMIT
        ? cities
            .filter(
              (city) =>
                Number(city.wni_count) > 0 &&
                Number.isFinite(Number(city.center_lat)) &&
                Number.isFinite(Number(city.center_lng)),
            )
            .map((city) => (
              <CityMarker
                key={city.id}
                city={city}
                selected={String(city.id) === String(selectedCityId)}
                onSelect={onSelectCity}
              />
            ))
        : pins.map((pin) => (
            <HomePin
              key={pin.profile_id}
              pin={pin}
              selected={String(pin.profile_id) === String(selectedPinId)}
              onSelect={onSelectPin}
            />
          ))}
    </>
  );
}

export function AdminMapCanvas(props) {
  return (
    <MapContainer
      center={[35.8617, 104.1954]}
      zoom={4}
      minZoom={3}
      maxZoom={18}
      scrollWheelZoom
      zoomControl={false}
      attributionControl={false}
      className="h-full w-full bg-slate-100"
    >
      <AdminExplorerMap {...props} />
    </MapContainer>
  );
}

function MapZoomButtons() {
  const map = useMap();
  const { t } = useLanguage();
  return (
    <div className="absolute bottom-4 left-4 z-[1000] flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        className="p-3 text-slate-700 hover:bg-slate-50"
        aria-label={t("map.zoomIn")}
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        className="border-t border-slate-200 p-3 text-slate-700 hover:bg-slate-50"
        aria-label={t("map.zoomOut")}
      >
        <Minus className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

export { CITY_ZOOM_LIMIT };
