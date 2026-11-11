import type { ItineraryInput } from "@/src/types/api";

export const itineraryPlaceTypeLabels: Record<ItineraryInput["place_type"], string> = {
  destination: "Destinasi",
  restaurant: "Restoran",
  mosque: "Masjid",
  hotel: "Hotel",
  custom_activity: "Aktivitas lain",
};
