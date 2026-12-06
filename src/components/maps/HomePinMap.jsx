import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

function MapViewport({ city }) {
  const map = useMap();

  useEffect(() => {
    const center = [Number(city?.center_lat), Number(city?.center_lng)];
    if (center.every(Number.isFinite)) {
      map.flyTo(center, 11, { duration: 0.6 });
    }
  }, [city?.id, city?.center_lat, city?.center_lng, map]);

  return null;
}

export default function HomePinMap({ city, pins = [], onSelectPin, pinLabel = "WNI home pin", className = "" }) {
  // peta ini dipakai panel admin untuk melihat pin rumah.
  const center = [Number(city?.center_lat), Number(city?.center_lng)];
  const mapCenter = center.every(Number.isFinite) ? center : [35.8617, 104.1954];

  return (
    <MapContainer
      center={mapCenter}
      zoom={city ? 11 : 4}
      minZoom={3}
      scrollWheelZoom
      className={`h-full min-h-[420px] w-full ${className}`}
    >
      <MapViewport city={city} />
      {/* leaflet mengambil gambar jalan dari tile openstreetmap. */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((pin) => {
        const latitude = Number(pin.lat ?? pin.home_lat);
        const longitude = Number(pin.lng ?? pin.home_lng);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

        return (
          <CircleMarker
            key={pin.profile_id ?? pin.id}
            center={[latitude, longitude]}
            radius={10}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: "#0b2b62",
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelectPin?.(pin) }}
          >
            <Popup>{pinLabel} #{pin.profile_id ?? pin.id}</Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
