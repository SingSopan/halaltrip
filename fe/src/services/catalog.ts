import { apiRequest } from "./client";
import { normalizeProviderDestination, recordsFromPayload } from "./recommendations";
import type { Pagination } from "@/src/types/api";
import type { Place } from "@/src/types/place";
import { categoryByKind, type PlaceKind } from "../lib/place-categories";

export type { PlaceKind };
export type PlaceFilters = {
  q?: string; city?: string; country?: string; cuisine?: string; halal_status?: string;
  price_range?: string; facility?: string; feature?: string; page?: number; page_size?: number;
};

type DirectoryPlace = Omit<Place, "category" | "source"> & { image_url?: string };
type LocalDestination = Omit<Place, "category" | "source" | "image"> & { image_url?: string; slug: string };

function queryString(filters: PlaceFilters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") params.set(key, String(value));
  const query = params.toString();
  return query ? `?${query}` : "";
}

let pendingDestinations: Promise<Place[]> | undefined;

function providerDestinations() {
  // The homepage and planner request all four categories concurrently.
  pendingDestinations ??= apiRequest<unknown>("/destinations")
    .then(payload => recordsFromPayload(payload).flatMap(raw => {
      const place = normalizeProviderDestination(raw);
      return place ? [place] : [];
    }))
    .finally(() => { pendingDestinations = undefined; });
  return pendingDestinations;
}

async function localPlaces(kind: PlaceKind, filters: PlaceFilters): Promise<Place[]> {
  if (kind === "destinations") return getLocalDestinations(filters.city);
  const items: Place[] = [];
  // Merge before paging so a local entry and its API equivalent occupy one slot.
  for (let page = 1; ; page++) {
    const query = queryString({ ...filters, page, page_size: 100 });
    const response = await apiRequest<{ data: DirectoryPlace[]; pagination: Pagination }>(`/${kind}${query}`);
    for (const place of response.data) {
      items.push({ ...place, image: place.image_url ?? place.image, category: categoryByKind[kind], source: "directory" });
    }
    if (!response.data.length || page >= response.pagination.total_pages) return items;
  }
}

function placeKey(place: Place) {
  const city = place.city.trim().toLowerCase();
  const name = place.name.trim().toLowerCase();
  // The provider sometimes appends the city, e.g. "Masjid Istiqlal Jakarta".
  const base = city && name.endsWith(" " + city) ? name.slice(0, -city.length - 1) : name;
  return [base, city, place.country.toLowerCase()].join("|");
}

export async function matchingPlaces(kind: PlaceKind, filters: PlaceFilters): Promise<Place[]> {
  const [local, provider] = await Promise.allSettled([localPlaces(kind, filters), providerDestinations()]);
  if (local.status === "rejected" && provider.status === "rejected") throw provider.reason;
  const directory = local.status === "fulfilled" ? local.value : [];
  const external = provider.status === "fulfilled" ? provider.value : [];
  const query = filters.q?.trim().toLowerCase();
  const city = filters.city?.trim().toLowerCase();
  const country = filters.country?.trim().toLowerCase();
  const cuisine = filters.cuisine?.trim().toLowerCase();
  const seen = new Set<string>();
  return [...directory, ...external].filter(place => {
    if (place.category !== categoryByKind[kind]) return false;
    if (place.source === "provider" || kind === "destinations") {
      if (query && ![place.name, place.city, place.country].join(" ").toLowerCase().includes(query)) return false;
      if (city && !place.city.toLowerCase().includes(city)) return false;
      if (country && place.country.toLowerCase() !== country) return false;
      if (filters.feature || filters.facility || filters.price_range) return false;
      if (filters.halal_status && filters.halal_status !== "unknown") return false;
      if (cuisine && !place.types?.some(tag => tag.replaceAll("_", " ").includes(cuisine))) return false;
    }
    const key = placeKey(place);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function placePage(items: Place[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    pagination: { page, page_size: pageSize, total: items.length, total_pages: Math.ceil(items.length / pageSize) },
  };
}

export async function listPlaces(kind: PlaceKind, filters: PlaceFilters = {}) {
  return placePage(await matchingPlaces(kind, filters), filters.page ?? 1, filters.page_size ?? 20);
}

export async function getPlace(kind: PlaceKind, id: string): Promise<Place> {
  const isLocal = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  if (isLocal && kind === "destinations") {
    const response = await apiRequest<{ data: LocalDestination }>(`/catalog/destinations/${encodeURIComponent(id)}`);
    return { ...response.data, image: response.data.image_url, category: "Destination", source: "directory" };
  }
  if (!isLocal) {
    const payload = await apiRequest<unknown>(`/destinations/${encodeURIComponent(id)}`);
    const place = normalizeProviderDestination(payload);
    if (!place) throw new Error("Provider mengirim format detail destinasi yang tidak dikenali.");
    return place;
  }
  const response = await apiRequest<{ data: DirectoryPlace }>(`/${kind}/${encodeURIComponent(id)}`);
  return { ...response.data, image: response.data.image_url ?? response.data.image, category: categoryByKind[kind], source: "directory" };
}

export async function getSavedPlaces(token: string) {
  const response = await apiRequest<{ data: { place_type: "restaurant" | "mosque" | "hotel"; place: DirectoryPlace; saved_at: string }[] }>("/saved-places", { token });
  return response.data.map((saved) => ({
    ...saved,
    place: { ...saved.place, image: saved.place.image_url ?? saved.place.image, category: categoryByKind[`${saved.place_type}s` as PlaceKind], source: "directory" as const },
  }));
}

export async function getLocalDestinations(city = "") {
  const response = await apiRequest<{ data: LocalDestination[] }>(`/catalog/destinations${queryString({ city })}`);
  return response.data.map((place) => ({ ...place, image: place.image_url, category: "Destination" as const, source: "directory" as const }));
}

export function savePlace(token: string, place_type: "restaurant" | "mosque" | "hotel", place_id: string) {
  return apiRequest<{ place_type: string; place_id: string }>("/saved-places", { method: "POST", token, body: { place_type, place_id } });
}

export function removeSavedPlace(token: string, place_type: "restaurant" | "mosque" | "hotel", place_id: string) {
  return apiRequest<void>(`/saved-places/${place_type}/${encodeURIComponent(place_id)}`, { method: "DELETE", token });
}
