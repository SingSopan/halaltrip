import { apiRequest } from "./client";
import type { ItineraryInput, ItineraryItem, ItineraryPatch, Trip, TripInput, TripPatch } from "@/src/types/api";

export async function listTrips(token: string) {
  return (await apiRequest<{ data: Trip[] }>("/trips", { token })).data;
}
export async function getTrip(token: string, tripId: string) {
  return (await apiRequest<{ data: Trip }>(`/trips/${encodeURIComponent(tripId)}`, { token })).data;
}
export async function createTrip(token: string, input: TripInput & { itinerary_items?: ItineraryInput[] }) {
  const response = await apiRequest<{ data: Trip; itinerary_items_saved?: number }>("/trips", { method: "POST", token, body: input });
  // Older API instances accept extra JSON fields but only create the trip.
  if (input.itinerary_items?.length && response.itinerary_items_saved === undefined) {
    try {
      for (const item of input.itinerary_items) await createItineraryItem(token, response.data.id, item);
    } catch (cause) {
      try { await deleteTrip(token, response.data.id); }
      catch { throw new Error("Sebagian jadwal gagal disimpan. Periksa koleksi perjalanan sebelum mencoba lagi."); }
      throw cause;
    }
  }
  return response.data;
}
export async function updateTrip(token: string, tripId: string, input: TripPatch) {
  return (await apiRequest<{ data: Trip }>(`/trips/${encodeURIComponent(tripId)}`, { method: "PATCH", token, body: input })).data;
}
export function deleteTrip(token: string, tripId: string) {
  return apiRequest<void>(`/trips/${encodeURIComponent(tripId)}`, { method: "DELETE", token });
}
export async function listItinerary(token: string, tripId: string) {
  return (await apiRequest<{ data: ItineraryItem[] }>(`/trips/${encodeURIComponent(tripId)}/itinerary-items`, { token })).data;
}
export async function createItineraryItem(token: string, tripId: string, input: ItineraryInput) {
  return (await apiRequest<{ data: ItineraryItem }>(`/trips/${encodeURIComponent(tripId)}/itinerary-items`, { method: "POST", token, body: input })).data;
}
export async function updateItineraryItem(token: string, tripId: string, itemId: string, input: ItineraryPatch) {
  return (await apiRequest<{ data: ItineraryItem }>(`/trips/${encodeURIComponent(tripId)}/itinerary-items/${encodeURIComponent(itemId)}`, { method: "PATCH", token, body: input })).data;
}
export function deleteItineraryItem(token: string, tripId: string, itemId: string) {
  return apiRequest<void>(`/trips/${encodeURIComponent(tripId)}/itinerary-items/${encodeURIComponent(itemId)}`, { method: "DELETE", token });
}
export function reorderItinerary(token: string, tripId: string, item_ids: string[]) {
  return apiRequest<void>(`/trips/${encodeURIComponent(tripId)}/itinerary-items/order`, { method: "PUT", token, body: { item_ids } });
}
