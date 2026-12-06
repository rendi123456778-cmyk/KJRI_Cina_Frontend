import { useEffect, useRef } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

function CityViewport({ city }) {
  const map = useMap();
  const previousCityId = useRef(city?.id);
  useEffect(() => {
    if (previousCityId.current === city?.id) return;
    previousCityId.current = city?.id;
    const center = [Number(city?.center_lat), Number(city?.center_lng)];
    if (center.every(Number.isFinite)) map.flyTo(center, 11, { duration: 0.5 });
  }, [city?.id, city?.center_lat, city?.center_lng, map]);
  return null;
}

function ChooseLocation({ onChoose }) {
  // klik peta diterjemahkan jadi latitude dan longitude untuk form.
  useMapEvents({ click(event) { onChoose?.(event.latlng); } });
  return null;
}

export default function HomeCoordinatePickerMap({ city, coordinates, onChoose, className = "" }) {
  const selected = [Number(coordinates?.lat), Number(coordinates?.lng)];
  const hasCoordinateValues = coordinates?.lat !== "" && coordinates?.lat != null && coordinates?.lng !== "" && coordinates?.lng != null;
  const hasSelected = hasCoordinateValues && selected.every(Number.isFinite);
  const cityCenter = [Number(city?.center_lat), Number(city?.center_lng)];
  const center = hasSelected ? selected : cityCenter.every(Number.isFinite) ? cityCenter : [35.8617, 104.1954];

  // mulai dari titik tersimpan atau tengah kota, lalu gambar pin pilihan.
  return <MapContainer center={center} zoom={11} scrollWheelZoom className={`h-full min-h-[240px] w-full ${className}`}>
    <CityViewport city={city} />
    <ChooseLocation onChoose={onChoose} />
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
    {hasSelected && <CircleMarker center={selected} radius={9} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#0b2b62", fillOpacity: 1 }} />}
  </MapContainer>;
}
