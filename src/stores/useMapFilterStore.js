import { create } from "zustand";

export const useMapFilterStore = create((set) => ({
  selectedCityId: "",
  setSelectedCityId: (selectedCityId) => set({ selectedCityId }),
}));
