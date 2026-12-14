import { useEffect, useRef } from "react";
import { formatName } from "../../utils/formatName";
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
function FocusSelectedPin({ pins, selectedPinId, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (selectedPinId == null) return;

    const pin = pins.find(
      (item) => String(item.profile_id ?? item.id) === String(selectedPinId),
    );

    if (!pin) return;

    const latitude = Number(pin.lat ?? pin.home_lat);
    const longitude = Number(pin.lng ?? pin.home_lng);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    map.flyTo([latitude, longitude], Math.max(map.getZoom(), 14), {
      duration: 0.6,
    });

    markerRefs.current.get(String(selectedPinId))?.openPopup();
  }, [pins, selectedPinId, map, markerRefs]);

  return null;
}

export default function HomePinMap({
  city,
  pins = [],
  onSelectPin,
  selectedPinId,
  pinLabel = "WNI home pin",
  className = "",
}) {
  const markerRefs = useRef(new Map());
  // peta ini dipakai panel admin untuk melihat pin rumah.
  const center = [Number(city?.center_lat), Number(city?.center_lng)];
  const mapCenter = center.every(Number.isFinite)
    ? center
    : [35.8617, 104.1954];

  return (
    <MapContainer
      center={mapCenter}
      zoom={city ? 11 : 4}
      minZoom={3}
      scrollWheelZoom
      className={`h-full min-h-[420px] w-full ${className}`}
    >
      <MapViewport city={city} />
      <FocusSelectedPin
        pins={pins}
        selectedPinId={selectedPinId}
        markerRefs={markerRefs}
      />
      {/* leaflet mengambil gambar jalan dari tile openstreetmap. */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((pin) => {
        const latitude = Number(pin.lat ?? pin.home_lat);
        const longitude = Number(pin.lng ?? pin.home_lng);
        const markerId = String(pin.profile_id ?? pin.id);
        const isSelected = markerId === String(selectedPinId);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude))
          return null;

        return (
          <CircleMarker
            key={markerId}
            ref={(marker) => {
              if (marker) {
                markerRefs.current.set(markerId, marker);
              } else {
                markerRefs.current.delete(markerId);
              }
            }}
            center={[latitude, longitude]}
            radius={isSelected ? 13 : 10}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: isSelected ? "#0d9488" : "#0b2b62",
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelectPin?.(pin) }}
          >
            <Popup>
              {formatName(pin.name) ||
                `${pinLabel} #${pin.profile_id ?? pin.id}`}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
