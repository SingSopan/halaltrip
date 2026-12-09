export type CityChoice = { label: string; country?: string };

export const citySuggestions: CityChoice[] = [
  "Jakarta", "Jambi", "Jayapura", "Jember", "Jepara", "Jombang", "Yogyakarta", "Bandung", "Bogor", "Denpasar", "Surabaya", "Malang", "Semarang", "Surakarta", "Medan", "Padang", "Palembang", "Banda Aceh", "Makassar", "Mataram", "Balikpapan", "Banjarmasin", "Manado", "Pontianak", "Pekanbaru", "Batu", "Magelang",
].map((label) => ({ label, country: "Indonesia" }));

export function filterCities(cities: CityChoice[], query: string) {
  const seen = new Set<string>();
  return cities.filter((city) => {
    const key = city.label.trim().toLocaleLowerCase("id-ID");
    const identity = key + "|" + (city.country || "").toLocaleLowerCase("id-ID");
    if (!key.startsWith(query.trim().toLocaleLowerCase("id-ID")) || seen.has(identity)) return false;
    seen.add(identity);
    return true;
  }).slice(0, 8);
}

export function tripCity(notes?: string) {
  return notes?.match(/^Tujuan:\s*([^,·\n]+)/)?.[1].trim() || "";
}

export function cityCover(city: string) {
  const covers: Record<string, string> = { jakarta: "jakarta.jpg", yogyakarta: "yogyakarta.jpg", bali: "bali-bedugul.jpg", magelang: "borobudur.jpg" };
  return covers[city.trim().toLocaleLowerCase("id-ID")] ? "/travel/" + covers[city.trim().toLocaleLowerCase("id-ID")] : undefined;
}
