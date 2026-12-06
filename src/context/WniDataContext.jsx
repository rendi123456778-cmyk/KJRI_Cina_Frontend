import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../utils/api.js";
import { useAuth } from "./useAuth.js";
import { WniDataContext } from "./WniDataContextValue.js";
import { WNI_CITIES_QUERY_KEY } from "./WniDataQuery.js";

async function fetchWniCities() {
  // ringkasan kota dipakai beberapa layar dan isinya cuma jumlah agregat.
  const response = await api.get("/map/cities");
  return response.data.data ?? [];
}

export function WniDataProvider({ children }) {
  const { user } = useAuth();
  // react query menyimpan ringkasan kota supaya layar gak minta ulang terus.
  const citiesQuery = useQuery({
    queryKey: WNI_CITIES_QUERY_KEY,
    queryFn: fetchWniCities,
    enabled: Boolean(user?.id),
  });

  const value = useMemo(
    () => ({
      cities: citiesQuery.data ?? [],
      citiesLoading: Boolean(user?.id) && citiesQuery.isPending,
      citiesError: citiesQuery.error,
      refreshCities: citiesQuery.refetch,
    }),
    [
      citiesQuery.data,
      citiesQuery.error,
      citiesQuery.isPending,
      citiesQuery.refetch,
      user?.id,
    ],
  );

  return (
    <WniDataContext.Provider value={value}>{children}</WniDataContext.Provider>
  );
}
