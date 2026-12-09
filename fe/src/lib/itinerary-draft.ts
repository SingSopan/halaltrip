import type { Activity, Interest, ItineraryInput, TravelType } from "../types/api";
import type { Place, PlaceCategory } from "../types/place";

export const travelLabels: Record<TravelType, string> = { Solo: "Sendiri", Couple: "Berdua", Family: "Keluarga", Friends: "Bersama teman" };
export const activityLabels: Record<Activity, string> = { Relaxing: "Santai", Exploration: "Eksplorasi", Adventure: "Petualangan" };
export const interestLabels: Record<Interest, string> = { culture: "Budaya", culinary: "Kuliner", nature: "Alam", shopping: "Belanja", history: "Sejarah", adventure: "Petualangan" };
export const placeTypes: Record<PlaceCategory, ItineraryInput["place_type"]> = { Destination: "destination", Restaurant: "restaurant", Mosque: "mosque", Hotel: "hotel" };
export type Settings = {
  city: string; country: string; startDate: string; endDate: string;
  travelType: TravelType; travelers: number; activity: Activity; interests: Interest[];
};
export type DraftItem = ItineraryInput & { key: string; scheduled_date: string };
export type Plan = { settings: Settings; title: string; items: DraftItem[]; catalog: Place[] };

export function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

const dayMs = 86_400_000;
export function tripDates(start: string, end: string) {
  const from = Date.parse(start + "T00:00:00Z");
  const count = (Date.parse(end + "T00:00:00Z") - from) / dayMs + 1;
  if (!Number.isInteger(count) || count < 1 || count > 30) return [];
  return Array.from({ length: count }, (_, index) => new Date(from + index * dayMs).toISOString().slice(0, 10));
}
export function formatDay(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));
}
export function placeItem(place: Place): ItineraryInput {
  return { title: place.name, place_type: placeTypes[place.category], external_place_id: place.id || undefined, description: place.description || place.address };
}

const themes: Record<Interest, { ideas: string[]; match: RegExp }> = {
  culture: { ideas: ["Jelajahi kerajinan lokal", "Cari pameran seni", "Kenali arsitektur setempat"], match: /budaya|seni|galeri|kerajinan|art gallery/i },
  culinary: { ideas: ["Jelajahi pasar bahan pangan", "Coba sarapan khas setempat", "Cari oleh-oleh kuliner"], match: /kuliner|makan|pasar|food/i },
  nature: { ideas: ["Jalan pagi di ruang terbuka", "Cari tempat mengamati burung", "Piknik di area hijau"], match: /taman|pantai|hutan|danau|park|alam/i },
  shopping: { ideas: ["Jelajahi pasar dan toko lokal", "Cari produk perajin setempat", "Pilih oleh-oleh khas"], match: /pasar|toko|belanja|market|mall/i },
  history: { ideas: ["Telusuri jejak sejarah kota", "Cari museum sejarah lokal", "Jelajahi bangunan bersejarah"], match: /museum|sejarah|monumen|heritage|historic/i },
  adventure: { ideas: ["Eksplorasi rute jalan kaki baru", "Cari rute bersepeda", "Jelajahi kawasan luar ruang"], match: /bukit|jalur|hiking|trail|gunung/i },
};
const morningStart: Record<TravelType, string> = { Solo: "08:30", Couple: "09:00", Family: "09:30", Friends: "08:45" };
const companionIdeas: Record<TravelType, string> = {
  Solo: "Jalan kaki dan berburu foto sendiri", Couple: "Jalan sore berdua",
  Family: "Waktu bermain dan istirahat keluarga", Friends: "Jelajahi lingkungan sekitar bersama teman",
};

export function generatePlan(settings: Settings, places: Place[], preferred?: Place): Plan {
  const { city, country, startDate, endDate, travelType, activity, interests } = settings;
  const dates = tripDates(startDate, endDate);
  if (!city.trim() || !dates.length) throw new Error("Isi kota dan pilih rentang perjalanan antara 1 dan 30 hari.");
  const normalize = (value: string) => value.trim().toLocaleLowerCase();
  const unique = new Set<string>();
  const catalog = (preferred ? [preferred, ...places] : places).filter((place) => {
    if (place.city && !normalize(place.city).includes(normalize(city))) return false;
    if (country.trim() && place.country && normalize(place.country) !== normalize(country)) return false;
    const key = place.category + "|" + normalize(place.name);
    if (unique.has(key)) return false;
    unique.add(key);
    return true;
  });
  const used = new Set<string>();
  const items: DraftItem[] = [];
  for (const [day, date] of dates.entries()) {
    const interest = interests[day % Math.max(1, interests.length)] ?? "culture";
    const theme = themes[interest];
    const idea = theme.ideas[Math.floor(day / Math.max(1, interests.length)) % theme.ideas.length];
    const add = (category: PlaceCategory | null, fallback: string, start: string, end: string, match?: RegExp) => {
      const choices = catalog.filter((p) => p.category === category && !used.has(normalize(p.name)));
      const place = choices.find((p) => p === preferred) ?? choices.find((p) => match?.test(p.name + " " + (p.description ?? ""))) ?? choices[0];
      if (place) used.add(normalize(place.name));
      const item = place ? placeItem(place) : { title: fallback, place_type: "custom_activity" as const };
      items.push({ ...item, key: date + "-" + start, scheduled_date: date, start_time: start, end_time: end });
    };
    const relaxed = activity === "Relaxing";
    add("Destination", idea + " di " + city, relaxed ? "10:00" : morningStart[travelType], "11:30", theme.match);
    items.push({
      key: date + "-transfer", title: "Menuju tempat makan siang", place_type: "custom_activity",
      description: "Sesuaikan moda dan durasi setelah menentukan titik berangkat dan tujuan.",
      transport_mode: "Belum dipilih", scheduled_date: date, start_time: "11:30", end_time: "11:45",
    });
    add("Restaurant", "Cari tempat makan siang sesuai preferensi halal", "11:45", "12:45");
    add("Mosque", "Jeda istirahat dan cari tempat salat", "13:00", "13:45");
    const remainingDestinations = catalog.filter((p) => p.category === "Destination" && !used.has(normalize(p.name))).length;
    if (!relaxed) add(remainingDestinations > dates.length - day - 1 ? "Destination" : null, companionIdeas[travelType], "14:30", "16:00");
    if (activity === "Adventure") add(null, "Susuri rute sore di " + city, "16:15", "17:15");
    if (day === 0 && (dates.length > 1 || preferred?.category === "Hotel")) add("Hotel", "Menuju penginapan dan beristirahat", "18:00", "19:00");
  }
  return { settings, title: "Perjalanan ke " + city.trim(), items, catalog };
}

