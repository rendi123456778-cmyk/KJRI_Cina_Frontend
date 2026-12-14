import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useLanguage } from "../../context/useLanguage.js";

function FocusSelectedCity({ cities, selectedCityId }) {
  const map = useMap();

  useEffect(() => {
    const city = cities.find(
      (item) => Number(item.id) === Number(selectedCityId),
    );
    const latitude = Number(city?.center_lat);
    const longitude = Number(city?.center_lng);

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      map.flyTo([latitude, longitude], 6, { duration: 0.7 });
    }
  }, [cities, map, selectedCityId]);

  return null;
}

export default function CityDistributionMap({
  cities = [],
  selectedCityId,
  onSelectCity,
  heightClassName = "h-72 sm:h-[340px]",
}) {
  const { t } = useLanguage();
  // peta ini cuma menggambar kota yang punya warga, bukan titik rumah pribadi.
    const citiesWithResidents = cities.filter(
      (city) =>
        Number(city.wni_count) > 0 &&
        Number.isFinite(Number(city.center_lat)) &&
        Number.isFinite(Number(city.center_lng)),
    );

    return (
      <div className={`${heightClassName} overflow-hidden rounded-xl`}>
        {/* leaflet menampilkan tile openstreetmap dan pin jumlah warga per kota. */}
        <MapContainer
          center={[35.8617, 104.1954]}
          zoom={4}
          minZoom={3}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <FocusSelectedCity cities={cities} selectedCityId={selectedCityId} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {citiesWithResidents.map((city) => {
            const selected = Number(city.id) === Number(selectedCityId);

          return (
            <CircleMarker
              key={city.id}
              center={[Number(city.center_lat), Number(city.center_lng)]}
              radius={
                selected ? 13 : 10 + Math.min(Number(city.wni_count), 10) / 2
              }
              eventHandlers={{
                click: () => onSelectCity?.(city.id),
              }}
              pathOptions={{
                color: "#ffffff",
                weight: selected ? 3 : 2,
                fillColor: selected ? "#0b2b62" : "#0d9488",
                fillOpacity: 0.92,
              }}
            >
              <Popup>
                <strong>{city.name}</strong>
                <br />
                {city.province}
                <br />
                {city.wni_count} {t("map.wniRegistered")}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
