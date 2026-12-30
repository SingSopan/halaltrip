import type { PlaceCategory } from "../types/place";

export const categoryByKind = {
  destinations: "Destination",
  restaurants: "Restaurant",
  mosques: "Mosque",
  hotels: "Hotel",
} as const;

export type PlaceKind = keyof typeof categoryByKind;

export const categoryRoutes: Record<PlaceCategory, PlaceKind> = {
  Destination: "destinations", Restaurant: "restaurants", Mosque: "mosques", Hotel: "hotels",
};

export const categoryLabels: Record<PlaceCategory, string> = {
  Destination: "Wisata",
  Restaurant: "Tempat makan",
  Mosque: "Tempat religi",
  Hotel: "Hotel",
};

export const exploreLinks = Object.entries(categoryByKind).map(([kind, category]) => ({
  href: `/${kind}`, label: categoryLabels[category],
}));

export function destinationTypes(value: unknown): string[] {
  const tags = Array.isArray(value) ? value : [value];
  return tags.flatMap(tag => typeof tag === "string" ? tag.split(",") : [])
    .map(tag => tag.trim().toLowerCase().replace(/[ -]+/g, "_")).filter(Boolean);
}

// Ignore generic tags like "building". The first specific tag distinguishes
// parks with food stalls from restaurants that are also tourist attractions.
export function destinationCategory(types: string[]): PlaceCategory {
  for (const tag of types) {
    if (["religion", "place_of_worship", "mosque", "islam", "religious"].includes(tag)) return "Mosque";
    if (["accommodation", "hotel", "lodging"].includes(tag)) return "Hotel";
    if (["catering", "restaurant", "culinary", "food_court", "street_food", "fast_food", "cafe", "food"].includes(tag)) return "Restaurant";
    if (["park", "theme_park", "museum", "attraction", "zoo", "beach", "aquarium", "monument"].includes(tag)) return "Destination";
  }
  return "Destination";
}
