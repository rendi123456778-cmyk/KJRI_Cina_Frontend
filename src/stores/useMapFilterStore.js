import { create } from "zustand";

// zustand menyimpan kota pilihan supaya halaman peta dan daftar admin tetap nyambung.
export const useMapFilterStore = create((set) => ({
  selectedCityId: "",
  setSelectedCityId: (selectedCityId) => set({ selectedCityId }),
}));
