"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, MapPin, Sparkles, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createItineraryItem, createTrip, getDestinations, getHotels, getMosques, getRestaurants, recommendDestinations } from "@/src/services";
import { normalizeProviderDestination, type RecommendationInput } from "@/src/services/recommendations";
import type { Activity, Interest, TravelType, ItineraryInput } from "@/src/types/api";
import type { Place, PlaceCategory } from "@/src/types/place";
import { useAuthStore } from "@/src/stores/use-auth-store";

const interests: { value: Interest; label: string }[] = [
  { value: "culinary", label: "Kuliner" }, { value: "culture", label: "Budaya" },
  { value: "nature", label: "Alam" }, { value: "shopping", label: "Belanja" },
  { value: "adventure", label: "Petualangan" }, { value: "history", label: "Sejarah" },
];
const travelTypes: TravelType[] = ["Solo", "Couple", "Family", "Friends"];
const activities: Activity[] = ["Relaxing", "Exploration", "Adventure"];
const steps = ["Kota tujuan", "Preferensi", "Tanggal", "Anggaran", "Transportasi", "Itinerary"];
const commonCities = ["Jakarta", "Yogyakarta", "Medan", "Kuala Lumpur", "Bangkok"];
type DraftStop = { key: string; place: Place; date: string; start: string; end: string };
const kindFor: Record<PlaceCategory, ItineraryInput["place_type"]> = {
  Destination: "destination", Restaurant: "restaurant", Hotel: "hotel", Mosque: "mosque",
};

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function placeIdentity(place: Place) {
  const identity = place.id.trim()
    ? ["id", place.id.trim()]
    : ["name", place.name.trim().toLocaleLowerCase(), place.city.trim().toLocaleLowerCase()];
  return JSON.stringify([place.category, ...identity]);
}

export function Planner({ initial }: { initial?: { city?: string; startDate?: string; endDate?: string; travelType?: string } }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [step, setStep] = useState(1);
  const [city, setCity] = useState(initial?.city || "");
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [activeCityIndex, setActiveCityIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(initial?.startDate || dateOffset(7));
  const [endDate, setEndDate] = useState(initial?.endDate || dateOffset(9));
  const [origin, setOrigin] = useState("");
  const [travelType, setTravelType] = useState<TravelType>(initial?.travelType && travelTypes.includes(initial.travelType as TravelType) ? initial.travelType as TravelType : "Solo");
  const [activity, setActivity] = useState<Activity>("Exploration");
  const [interestsSelected, setInterestsSelected] = useState<Interest[]>([]);
  const [budget, setBudget] = useState("Moderate");
  const [transport, setTransport] = useState("Public transport");
  const [catalog, setCatalog] = useState<Place[]>([]);
  const [draft, setDraft] = useState<DraftStop[]>([]);
  const [formError, setFormError] = useState("");

  const cityCatalogQuery = useQuery({
    queryKey: ["planner-city-options"],
    queryFn: () => getDestinations({ page: 1, page_size: 100 }),
    staleTime: 5 * 60 * 1000,
  });
  const cityOptions = useMemo(() => Array.from(new Set([
    ...commonCities,
    ...(cityCatalogQuery.data ?? []).map((place) => place.city.trim()).filter(Boolean),
    initial?.city?.trim() ?? "",
  ])).filter(Boolean).sort((left, right) => left === (initial?.city ?? "") ? -1 : right === (initial?.city ?? "") ? 1 : left.localeCompare(right)), [cityCatalogQuery.data, initial?.city]);
  const filteredCityOptions = useMemo(() => cityOptions.filter((option) => option.toLowerCase().includes(city.trim().toLowerCase())), [cityOptions, city]);

  function selectCity(option: string) {
    setCity(option);
    setCityPickerOpen(false);
    setActiveCityIndex(0);
  }

  const days = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return [];
    const result: string[] = [];
    const cursor = new Date(`${startDate}T12:00:00`);
    const last = new Date(`${endDate}T12:00:00`);
    while (cursor <= last && result.length < 14) {
      result.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }, [startDate, endDate]);

  const recommendationInput: RecommendationInput = {
    interests: interestsSelected,
    activity,
    travel_type: travelType,
    top_n: 10,
  };

  const generateMutation = useMutation({
    mutationFn: async () => {
      const filters = { city: city.trim(), page: 1, page_size: 100 };
      const [destinationResult, restaurantResult, hotelResult, mosqueResult, recommendationResult] = await Promise.allSettled([
        getDestinations(filters), getRestaurants(filters), getHotels(filters), getMosques(filters),
        recommendDestinations(city, recommendationInput, token),
      ]);
      const recommendations = recommendationResult.status === "fulfilled"
        ? recommendationResult.value.flatMap((option) => {
            const place = normalizeProviderDestination(option.raw);
            return place ? [place] : [];
          })
        : [];
      const localPlaces = [destinationResult, restaurantResult, hotelResult, mosqueResult]
        .flatMap((result) => result.status === "fulfilled" ? result.value : []);
      const uniquePlaces = new Map<string, Place>();
      for (const place of [...recommendations, ...localPlaces]) {
        const identity = placeIdentity(place);
        const existing = uniquePlaces.get(identity);
        uniquePlaces.set(identity, existing ? { ...place, ...existing } : place);
      }
      const places = [...uniquePlaces.values()];
      if (!places.length) {
        const error = [destinationResult, restaurantResult, hotelResult, mosqueResult, recommendationResult]
          .find((result) => result.status === "rejected");
        throw error?.status === "rejected" ? error.reason : new Error(`Belum ada data tempat untuk ${city}.`);
      }
      return places;
    },
    onSuccess: (places) => {
      setCatalog(places);
      const dates = days.length ? days : [startDate];
      const destinations = places.filter((place) => place.category === "Destination");
      const restaurants = places.filter((place) => place.category === "Restaurant");
      const hotels = places.filter((place) => place.category === "Hotel");
      const mosques = places.filter((place) => place.category === "Mosque");
      const stops: DraftStop[] = [];
      const add = (place: Place | undefined, day: number, start: string, end: string) => {
        if (!place) return;
        // The same place can be listed in multiple catalogs, so avoid duplicate stops by name.
        if (stops.some((stop) => stop.place.name.toLowerCase() === place.name.toLowerCase())) return;
        stops.push({ key: `${place.category}:${place.id || place.name}:${stops.length}`, place, date: dates[Math.min(day, dates.length - 1)], start, end });
      };
      if (hotels[0]) add(hotels[0], 0, "14:00", "14:30");
      for (let day = 0; day < Math.min(dates.length, 7); day += 1) {
        add(destinations[day], day, "09:00", "11:00");
        add(mosques[day], day, "12:00", "12:45");
        add(restaurants[day], day, "13:00", "14:00");
      }
      if (!stops.length) {
        setFormError(`Belum ada rekomendasi untuk ${city}. Coba pilih kota lain.`);
        return;
      }
      setDraft(stops);
      setStep(6);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trip = await createTrip(token!, {
        title: title.trim() || `Perjalanan ${city}`,
        start_date: startDate,
        end_date: endDate,
        origin: origin.trim() || undefined,
        status: "planning",
        notes: `Preferensi: ${interestsSelected.join(", ") || "bebas"}; aktivitas ${activity}; ${travelType}; anggaran ${budget}; transportasi ${transport}.`,
      });
      for (const stop of draft) {
        await createItineraryItem(token!, trip.id, {
          title: stop.place.name,
          description: stop.place.description || stop.place.address || `Rencana ${stop.place.category.toLowerCase()} di ${stop.place.city}.`,
          place_type: kindFor[stop.place.category],
          ...(stop.place.id ? { external_place_id: stop.place.id } : {}),
          scheduled_date: stop.date,
          start_time: stop.start,
          end_time: stop.end,
          transport_mode: transport,
        });
      }
      return trip;
    },
    onSuccess: async (trip) => {
      await queryClient.invalidateQueries({ queryKey: ["trips", user?.id] });
      router.push(`/trips/${trip.id}`);
    },
  });

  function moveStop(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  function updateStop(index: number, changes: Partial<DraftStop>) {
    setDraft((current) => current.map((stop, currentIndex) => currentIndex === index ? { ...stop, ...changes } : stop));
  }
  function addPlace(placeId: string) {
    const place = catalog.find((item) => placeIdentity(item) === placeId);
    if (place && !draft.some((stop) => stop.place.name === place.name)) {
      setDraft((current) => [...current, { key: `${place.category}:${place.id || place.name}:${Date.now()}`, place, date: days[0] || startDate, start: "15:00", end: "16:00" }]);
    }
  }
  function generate() {
    setFormError("");
    if (!city.trim()) return setFormError("Isi kota tujuan terlebih dahulu.");
    if (!startDate || !endDate || endDate < startDate) return setFormError("Pastikan tanggal selesai tidak sebelum tanggal mulai.");
    generateMutation.mutate();
  }
  function save() {
    setFormError("");
    if (!token) return router.push("/login");
    if (!draft.length) return setFormError("Tambahkan setidaknya satu tempat ke itinerary.");
    if (draft.some((stop) => !stop.date || stop.date < startDate || stop.date > endDate || stop.end <= stop.start)) return setFormError("Periksa tanggal dan jam setiap tempat.");
    saveMutation.mutate();
  }

  const byDay = days.map((date) => ({ date, stops: draft.filter((stop) => stop.date === date) }));
  const addable = catalog.filter((place) => !draft.some((stop) => stop.place.name === place.name));

  return <div className="planner-layout"><div className="planner-main">
    <Link href="/" className="back-link"><ArrowLeft size={15} /> Kembali ke beranda</Link>
    <h1>Susun perjalanan Anda.</h1>
    <p className="planner-intro">Pilih tujuan dan gaya perjalanan. Kami akan menyiapkan rencana yang bisa Anda sesuaikan.</p>
    <div className="stepper" aria-label="Langkah trip planner">{steps.map((label, index) => <div key={label} className={step === index + 1 ? "step active" : step > index + 1 ? "step done" : "step"}><span>{step > index + 1 ? <Check size={13} /> : index + 1}</span><small>{label}</small></div>)}</div>

    {step === 1 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 1</span><h2>Mau ke kota mana?</h2></div><div className="planner-city-field"><label className="form-label" htmlFor="planner-city">Kota tujuan</label><div className="city-picker" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setCityPickerOpen(false); }}><div className="city-picker-field"><input id="planner-city" type="text" role="combobox" aria-autocomplete="list" aria-expanded={cityPickerOpen} aria-controls="planner-city-options" aria-activedescendant={cityPickerOpen && filteredCityOptions[activeCityIndex] ? `planner-city-option-${activeCityIndex}` : undefined} autoComplete="off" value={city} placeholder="Ketik atau pilih kota tujuan" onChange={(event) => { setCity(event.target.value); setCityPickerOpen(true); setActiveCityIndex(0); }} onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); if (!cityPickerOpen) { setCityPickerOpen(true); setActiveCityIndex(0); } else setActiveCityIndex((current) => Math.min(current + 1, Math.max(filteredCityOptions.length - 1, 0))); } else if (event.key === "ArrowUp") { event.preventDefault(); if (!cityPickerOpen) { setCityPickerOpen(true); setActiveCityIndex(0); } else setActiveCityIndex((current) => Math.max(current - 1, 0)); } else if (event.key === "Enter" && cityPickerOpen && filteredCityOptions[activeCityIndex]) { event.preventDefault(); selectCity(filteredCityOptions[activeCityIndex]); } else if (event.key === "Escape") { setCityPickerOpen(false); } }} /><button type="button" aria-label={cityPickerOpen ? "Tutup pilihan kota" : "Tampilkan pilihan kota"} aria-expanded={cityPickerOpen} onClick={() => { setCityPickerOpen((open) => !open); setActiveCityIndex(0); }}><ChevronDown size={18} /></button></div>{cityPickerOpen && <ul id="planner-city-options" className="city-picker-options" role="listbox">{filteredCityOptions.length ? filteredCityOptions.map((option, index) => <li key={option} id={`planner-city-option-${index}`} role="option" aria-selected={activeCityIndex === index}><button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={() => selectCity(option)}>{option}</button></li>) : <li className="city-picker-empty" role="presentation">Tidak ada pilihan yang cocok</li>}</ul>}</div></div>{cityCatalogQuery.isError && <p className="api-message">Kota belum dapat dimuat. Pilihan populer tetap tersedia. <button className="button outline" onClick={() => void cityCatalogQuery.refetch()}>Coba lagi</button></p>}<label className="form-label">Nama perjalanan<input className="form-input" value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder={city ? `Perjalanan ${city}` : "Contoh: Liburan akhir pekan"} /></label><div className="planner-nav"><span /><button className="button primary" disabled={!city.trim()} onClick={() => { setFormError(""); setStep(2); }}>Lanjut ke preferensi <ArrowRight size={15} /></button></div></section>}

    {step === 2 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 2</span><h2>Apa yang Anda sukai?</h2><p>Pilih minat untuk perjalanan Anda ke {city}.</p></div><fieldset className="recommend-fieldset"><legend>Minat perjalanan</legend><div className="preference-options">{interests.map((option) => <label className="choice" key={option.value}><input type="checkbox" checked={interestsSelected.includes(option.value)} onChange={(event) => setInterestsSelected((current) => event.target.checked ? [...current, option.value] : current.filter((value) => value !== option.value))} /><span>{option.label}</span></label>)}</div></fieldset><div className="form-two"><label className="form-label">Aktivitas<select className="form-input" value={activity} onChange={(event) => setActivity(event.target.value as Activity)}>{activities.map((option) => <option key={option} value={option}>{option}</option>)}</select></label><label className="form-label">Tipe perjalanan<select className="form-input" value={travelType} onChange={(event) => setTravelType(event.target.value as TravelType)}>{travelTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></label></div><div className="planner-nav"><button className="button outline" onClick={() => setStep(1)}><ArrowLeft size={15} /> Ubah kota</button><button className="button primary" disabled={!interestsSelected.length} onClick={() => { setFormError(""); setStep(3); }}>Lanjutkan <ArrowRight size={15} /></button></div></section>}

    {step === 3 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 3</span><h2>Kapan Anda bepergian?</h2><p>Itinerary otomatis akan mengikuti tanggal ini dan dapat diedit.</p></div><div className="form-two"><label className="form-label">Tanggal mulai<input className="form-input" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label className="form-label">Tanggal selesai<input className="form-input" type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div><label className="form-label">Kota asal<input className="form-input" value={origin} onChange={(event) => setOrigin(event.target.value)} placeholder="Opsional" /></label><div className="planner-nav"><button className="button outline" onClick={() => setStep(2)}><ArrowLeft size={15} /> Kembali</button><button className="button primary" onClick={() => setStep(4)}>Lanjutkan <ArrowRight size={15} /></button></div></section>}

    {step === 4 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 4</span><h2>Atur anggaran perjalanan</h2></div><label className="form-label">Kisaran anggaran<select className="form-input" value={budget} onChange={(event) => setBudget(event.target.value)}><option value="Budget">Hemat</option><option value="Moderate">Menengah</option><option value="Comfortable">Nyaman</option><option value="Luxury">Premium</option></select></label><div className="planner-nav"><button className="button outline" onClick={() => setStep(3)}><ArrowLeft size={15} /> Kembali</button><button className="button primary" onClick={() => setStep(5)}>Lanjutkan <ArrowRight size={15} /></button></div></section>}

    {step === 5 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 5</span><h2>Bagaimana Anda ingin berkeliling?</h2></div><label className="form-label">Transportasi<select className="form-input" value={transport} onChange={(event) => setTransport(event.target.value)}>{["Public transport", "Walking", "Car", "Ride-hailing", "Flexible"].map((option) => <option key={option}>{option}</option>)}</select></label>{(formError || generateMutation.error) && <p className="error-text" role="alert">{formError || "Rencana belum dapat dibuat. Periksa koneksi, lalu coba lagi."}</p>}<div className="planner-nav"><button className="button outline" onClick={() => setStep(4)}><ArrowLeft size={15} /> Kembali</button><button className="button primary" disabled={generateMutation.isPending} onClick={generate}>{generateMutation.isPending ? "Menyusun rencana..." : "Buat itinerary otomatis"} <Sparkles size={15} /></button></div></section>}

    {step === 6 && <section className="planner-form-panel"><div className="planner-question"><span>LANGKAH 6 · DRAF ANDA</span><h2>Itinerary {city}</h2><p>Ubah tempat, hari, dan waktu; gunakan panah untuk mengatur urutan.</p></div>

      {byDay.map(({ date, stops }) => <section className="planner-day" key={date}><h3>{new Date(`${date}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</h3>{stops.map((stop) => { const index = draft.findIndex((item) => item.key === stop.key); return <article className="planner-stop" key={stop.key}>
        {stop.place.image ? <img src={stop.place.image} alt="" /> : <div className="planner-stop-image"><MapPin size={19} /></div>}
        <div className="planner-stop-content"><span className="eyebrow">{stop.place.category.toUpperCase()}</span><strong>{stop.place.name}</strong><p>{stop.place.description || stop.place.address || `${stop.place.city}, ${stop.place.country}`}</p><div className="planner-stop-edit"><label>Tanggal<input type="date" min={startDate} max={endDate} value={stop.date} onChange={(event) => updateStop(index, { date: event.target.value })} /></label><label>Mulai<input type="time" value={stop.start} onChange={(event) => updateStop(index, { start: event.target.value })} /></label><label>Selesai<input type="time" value={stop.end} onChange={(event) => updateStop(index, { end: event.target.value })} /></label></div></div>
        <div className="planner-stop-actions"><button aria-label="Pindah ke atas" disabled={index === 0} onClick={() => moveStop(index, -1)}><ArrowUp size={15} /></button><button aria-label="Pindah ke bawah" disabled={index === draft.length - 1} onClick={() => moveStop(index, 1)}><ArrowDown size={15} /></button><button aria-label={`Hapus ${stop.place.name}`} onClick={() => setDraft((current) => current.filter((item) => item.key !== stop.key))}><Trash2 size={15} /></button></div>
      </article>; })}{stops.length === 0 && <p className="planner-day-empty">Belum ada tempat untuk hari ini.</p>}</section>)}
      {addable.length > 0 && <label className="planner-add-place">Tambahkan tempat<select className="form-input" value="" onChange={(event) => addPlace(event.target.value)}><option value="">Pilih tempat</option>{addable.map((place) => <option key={placeIdentity(place)} value={placeIdentity(place)}>{place.name} · {place.category}</option>)}</select></label>}
      {!token && <p>Masuk untuk menyimpan rencana ini ke akun Anda.</p>}
      {(formError || saveMutation.error) && <p className="error-text" role="alert">{formError || "Perjalanan belum dapat disimpan. Coba lagi sebentar."}</p>}
      <div className="planner-nav"><button className="button outline" onClick={() => setStep(5)}><ArrowLeft size={15} /> Kembali</button><button className="button primary" disabled={saveMutation.isPending || !draft.length} onClick={save}>{saveMutation.isPending ? "Menyimpan itinerary..." : token ? "Simpan perjalanan" : "Masuk untuk menyimpan"} <ArrowRight size={15} /></button></div>
    </section>}
    <p className="planner-footnote">Pastikan kembali jam buka dan waktu perjalanan sebelum berangkat.</p>
  </div><aside className="planner-aside"><div className="aside-card"><span className="eyebrow">RINGKASAN</span><h3>{city || "Pilih kota"}</h3><p>{title || `Perjalanan ${city}`}</p><p>{startDate} — {endDate}</p><p>{travelType} · {activity}</p><p>Anggaran: {budget}</p><p>{draft.length} tempat dalam draf</p></div></aside></div>;
}
