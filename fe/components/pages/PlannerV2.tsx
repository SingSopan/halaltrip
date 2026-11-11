"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, MapPin, Trash2 } from "lucide-react";
import { createItineraryItem, createTrip, deleteTrip, getDestinations, getHotels, getMosques, getRestaurants, recommendCities, recommendDestinations } from "@/src/services";
import { normalizeProviderDestination, type RecommendationInput } from "@/src/services/recommendations";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { Activity, Interest, ItineraryInput, TravelType } from "@/src/types/api";
import type { Place, PlaceCategory } from "@/src/types/place";

const interests: { value: Interest; label: string }[] = [
  { value: "culinary", label: "Kuliner" }, { value: "culture", label: "Budaya" },
  { value: "nature", label: "Alam" }, { value: "shopping", label: "Belanja" },
  { value: "adventure", label: "Petualangan" }, { value: "history", label: "Sejarah" },
];
const activities: Activity[] = ["Relaxing", "Exploration", "Adventure"];
const travelTypes: TravelType[] = ["Solo", "Couple", "Family", "Friends"];
const activityLabels: Record<Activity, string> = { Relaxing: "Santai", Exploration: "Eksplorasi", Adventure: "Petualangan" };
const travelTypeLabels: Record<TravelType, string> = { Solo: "Sendiri", Couple: "Berdua", Family: "Keluarga", Friends: "Teman" };
const categoryLabels: Record<PlaceCategory, string> = { Destination: "Destinasi", Restaurant: "Restoran", Hotel: "Hotel", Mosque: "Masjid" };
const steps = ["Informasi", "Preferensi", "Rekomendasi", "Jadwal", "Periksa"];
const placeTypes: Record<PlaceCategory, ItineraryInput["place_type"]> = {
  Destination: "destination", Restaurant: "restaurant", Hotel: "hotel", Mosque: "mosque",
};
type Stop = { key: string; place: Place; date: string; start: string; end: string; notes: string };
function defaultDate(offset: number) { const date = new Date(); date.setDate(date.getDate() + offset); return date.toISOString().slice(0, 10); }
function identity(place: Place) { return place.category + ":" + (place.id || place.name + ":" + place.city); }
function validImage(place: Place) { return Boolean(place.image && (/^https?:\/\//i.test(place.image) || place.image.startsWith("/"))); }
const storageKey = "halaltrip-planner-draft-v2";

export function PlannerV2({ initial }: { initial?: { city?: string; startDate?: string; endDate?: string; travelType?: string } }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [city, setCity] = useState(initial?.city ?? "");
  const [country, setCountry] = useState("");
  const [startDate, setStartDate] = useState(initial?.startDate ?? defaultDate(7));
  const [endDate, setEndDate] = useState(initial?.endDate ?? defaultDate(9));
  const [travelers, setTravelers] = useState(1);
  const [travelType, setTravelType] = useState<TravelType>(travelTypes.includes(initial?.travelType as TravelType) ? initial!.travelType as TravelType : "Solo");
  const [activity, setActivity] = useState<Activity>("Exploration");
  const [selectedInterests, setSelectedInterests] = useState<Interest[]>([]);
  const [catalog, setCatalog] = useState<Place[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw && !initial?.city) {
        const saved = JSON.parse(raw);
        setStep(Math.min(Math.max(Number(saved.step) || 1, 1), 5));
        setTitle(saved.title || ""); setCity(saved.city || ""); setCountry(saved.country || "");
        setStartDate(saved.startDate || defaultDate(7)); setEndDate(saved.endDate || defaultDate(9));
        setTravelers(saved.travelers || 1); setTravelType(saved.travelType || "Solo");
        setActivity(saved.activity || "Exploration"); setSelectedInterests(saved.selectedInterests || []);
        setCatalog(saved.catalog || []); setStops(saved.stops || []);
      }
    } catch { sessionStorage.removeItem(storageKey); }
    try { const pending = sessionStorage.getItem("halaltrip-planner-selected-place"); if (pending) { const place = JSON.parse(pending) as Place; setCatalog([place]); setStops([{ key: identity(place), place, date: initial?.startDate || defaultDate(7), start: "", end: "", notes: "" }]); sessionStorage.removeItem("halaltrip-planner-selected-place"); } } catch { sessionStorage.removeItem("halaltrip-planner-selected-place"); }
    setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initial?.city, initial?.startDate]);
  useEffect(() => {
    if (loaded) sessionStorage.setItem(storageKey, JSON.stringify({ step, title, city, country, startDate, endDate, travelers, travelType, activity, selectedInterests, catalog, stops }));
  }, [loaded, step, title, city, country, startDate, endDate, travelers, travelType, activity, selectedInterests, catalog, stops]);

  const dates = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return [];
    const result: string[] = [];
    const day = new Date(startDate + "T12:00:00");
    const last = new Date(endDate + "T12:00:00");
    while (day <= last && result.length < 30) { result.push(day.toISOString().slice(0, 10)); day.setDate(day.getDate() + 1); }
    return result;
  }, [startDate, endDate]);
  const recommendationInput: RecommendationInput = { interests: selectedInterests, activity, travel_type: travelType, top_n: 10 };
  const citiesQuery = useQuery({ queryKey: ["planner-cities", selectedInterests, activity, travelType], queryFn: () => recommendCities(recommendationInput, token), enabled: step === 3, staleTime: 300000 });
  const catalogMutation = useMutation({
    mutationFn: async () => {
      const filter = { city: city.trim(), page: 1, page_size: 100 };
      const results = await Promise.allSettled([
        getDestinations(filter), getRestaurants(filter), getHotels(filter), getMosques(filter),
        recommendDestinations(city.trim(), recommendationInput, token),
      ]);
      const places = results.slice(0, 4).flatMap((result) => result.status === "fulfilled" ? result.value as Place[] : []);
      const recommended = results[4].status === "fulfilled" ? results[4].value.flatMap((option) => { const place = normalizeProviderDestination(option.raw); return place ? [place] : []; }) : [];
      const unique = new Map<string, Place>();
      for (const place of [...recommended, ...places]) unique.set(identity(place), place);
      if (!unique.size) throw new Error("Belum ada rekomendasi untuk kota ini. Coba pilih kota lain.");
      return [...unique.values()];
    },
    onSuccess: (places) => setCatalog(places),
  });
  const saveMutation = useMutation({
    mutationFn: async () => {
      const trip = await createTrip(token!, {
        title: title.trim(), start_date: startDate, end_date: endDate, status: "planning",
        notes: "Tujuan: " + city + (country ? ", " + country : "") + "; " + travelers + " peserta; " + travelType + "; minat: " + selectedInterests.join(", ") + "; aktivitas: " + activity,
      });
      try {
        for (const stop of stops) await createItineraryItem(token!, trip.id, {
          title: stop.place.name, description: stop.place.description || stop.place.address,
          place_type: placeTypes[stop.place.category], ...(stop.place.id ? { external_place_id: stop.place.id } : {}),
          scheduled_date: stop.date, start_time: stop.start || undefined, end_time: stop.end || undefined, notes: stop.notes || undefined,
        });
        return trip;
      } catch (error) {
        try { await deleteTrip(token!, trip.id); }
        catch { throw new Error("Sebagian jadwal gagal disimpan. Perjalanan mungkin sudah dibuat; periksa daftar perjalanan sebelum mencoba lagi."); }
        throw error;
      }
    },
    onSuccess: async (trip) => {
      sessionStorage.removeItem(storageKey);
      await queryClient.invalidateQueries({ queryKey: ["trips", user?.id] });
      router.push("/trips/" + trip.id);
    },
  });
  function next() {
    setError("");
    if (step === 1 && (!title.trim() || !city.trim() || !startDate || !endDate)) { setError("Lengkapi nama, kota, dan tanggal perjalanan."); return; }
    if (step === 1 && (!Number.isInteger(travelers) || travelers < 1 || travelers > 99)) { setError("Jumlah peserta harus antara 1 dan 99."); return; }
    if (step === 1 && endDate < startDate) { setError("Tanggal selesai tidak boleh lebih awal."); return; }
    if (step === 2 && !selectedInterests.length) { setError("Pilih setidaknya satu minat perjalanan."); return; }
    if (step === 3 && !stops.length) { setError("Tambahkan setidaknya satu tempat dari rekomendasi."); return; }
    if (step === 4 && stops.some((stop) => !stop.date || stop.date < startDate || stop.date > endDate || (stop.start && stop.end && stop.end <= stop.start))) { setError("Periksa tanggal dan jam pada jadwal."); return; }
    setStep((value) => Math.min(5, value + 1));
  }
  function addPlace(place: Place) {
    if (stops.some((stop) => identity(stop.place) === identity(place))) return;
    setStops((current) => [...current, { key: identity(place), place, date: dates[0] || startDate, start: "", end: "", notes: "" }]);
  }
  function updateStop(key: string, patch: Partial<Stop>) { setStops((current) => current.map((stop) => stop.key === key ? { ...stop, ...patch } : stop)); }
  function moveStop(index: number, offset: -1 | 1) {
    setStops((current) => {
      const target = index + offset; if (target < 0 || target >= current.length) return current;
      const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next;
    });
  }
  return <div className="planner-layout"><div className="planner-main">
    <Link href="/trips" className="back-link"><ArrowLeft size={16} /> Perjalanan</Link>
    <h1>Rencanakan perjalanan.</h1><p className="planner-intro">Lima langkah untuk memilih tempat dan menyusun jadwal perjalanan.</p>
    <p className="planner-progress-label" aria-live="polite">Langkah {step} dari {steps.length}: {steps[step - 1]}</p>
    <ol className="stepper" aria-label="Tahap perencanaan">{steps.map((label, index) => <li key={label} className={step === index + 1 ? "step active" : step > index + 1 ? "step done" : "step"} aria-current={step === index + 1 ? "step" : undefined}><span>{step > index + 1 ? <Check size={15} /> : index + 1}</span><small>{label}</small></li>)}</ol>
    {step === 1 && <section className="planner-form-panel"><h2>Informasi perjalanan</h2><p>Mulai dari tujuan dan waktu perjalanan.</p><label className="form-label">Nama perjalanan<input className="form-input" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Liburan keluarga" /></label><div className="form-two"><label className="form-label">Kota tujuan<input className="form-input" required value={city} onChange={(event) => { setCity(event.target.value); setCatalog([]); setStops([]); }} placeholder="Contoh: Yogyakarta" /></label><label className="form-label">Negara<input className="form-input" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Opsional" /></label></div><div className="form-two"><label className="form-label">Tanggal mulai<input className="form-input" type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label className="form-label">Tanggal selesai<input className="form-input" type="date" required min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div><div className="form-two"><label className="form-label">Jumlah peserta<input className="form-input" type="number" min={1} max={99} value={travelers} onChange={(event) => setTravelers(Number(event.target.value))} /></label><label className="form-label">Tipe perjalanan<select className="form-input" value={travelType} onChange={(event) => setTravelType(event.target.value as TravelType)}>{travelTypes.map((type) => <option key={type} value={type}>{travelTypeLabels[type]}</option>)}</select></label></div></section>}
    {step === 2 && <section className="planner-form-panel"><h2>Preferensi perjalanan</h2><p>Preferensi ini dipakai untuk meminta rekomendasi dari layanan yang tersedia.</p><fieldset className="recommend-fieldset"><legend>Minat perjalanan</legend><div className="preference-options">{interests.map((interest) => <label className="choice" key={interest.value}><input type="checkbox" checked={selectedInterests.includes(interest.value)} onChange={(event) => setSelectedInterests((current) => event.target.checked ? [...current, interest.value] : current.filter((item) => item !== interest.value))} /><span>{interest.label}</span></label>)}</div></fieldset><label className="form-label">Aktivitas<select className="form-input" value={activity} onChange={(event) => setActivity(event.target.value as Activity)}>{activities.map((item) => <option key={item} value={item}>{activityLabels[item]}</option>)}</select></label></section>}
    {step === 3 && <section className="planner-form-panel"><h2>Pilih tempat</h2><p>Rekomendasi kota dan tempat berasal dari layanan yang terhubung. Pilih sendiri tempat yang ingin dimasukkan.</p>{citiesQuery.isLoading && <p role="status">Memuat saran kota...</p>}{citiesQuery.data?.length ? <div className="planner-city-suggestions"><span>Saran kota</span>{citiesQuery.data.map((option) => <button className="button outline" key={option.key} onClick={() => { setCity(option.label); setCountry(option.country || ""); setCatalog([]); setStops([]); }}>{option.label}{option.country ? ", " + option.country : ""}</button>)}</div> : citiesQuery.isError ? <p className="planner-note">Saran kota belum tersedia. Anda tetap dapat mencari tempat pada kota pilihan.</p> : null}<label className="form-label">Kota pilihan<input className="form-input" value={city} onChange={(event) => { setCity(event.target.value); setCatalog([]); setStops([]); }} /></label><button className="button primary" disabled={!city.trim() || catalogMutation.isPending} onClick={() => catalogMutation.mutate()}>{catalogMutation.isPending ? "Memuat tempat..." : "Tampilkan rekomendasi"}</button>{catalogMutation.isError && <p className="error-text" role="alert">{catalogMutation.error.message}</p>}{catalog.length > 0 && <div className="planner-place-list">{catalog.map((place) => { const selected = stops.some((stop) => stop.key === identity(place)); return <article key={identity(place)} className="planner-place-option"><div className="planner-place-thumb">{validImage(place) ? <img src={place.image} alt="" loading="lazy" decoding="async" /> : <MapPin size={22} />}</div><div><strong>{place.name}</strong><small>{categoryLabels[place.category]} · {[place.city, place.country].filter(Boolean).join(", ")}</small>{place.id && <Link href={"/" + place.category.toLowerCase() + "s/" + encodeURIComponent(place.id)} target="_blank">Lihat detail</Link>}</div><button className="button outline" disabled={selected} onClick={() => addPlace(place)}>{selected ? "Ditambahkan" : "Tambahkan"}</button></article>; })}</div>}</section>}
    {step === 4 && <section className="planner-form-panel"><h2>Susun jadwal</h2><p>Atur hari, jam, catatan, dan urutan aktivitas. Jam bersifat opsional.</p>{dates.map((date) => <section key={date} className="planner-day"><h3>{new Date(date + "T12:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</h3>{stops.filter((stop) => stop.date === date).map((stop) => { const index = stops.findIndex((item) => item.key === stop.key); return <article className="planner-stop" key={stop.key}><div className="planner-stop-content"><strong>{stop.place.name}</strong><p>{categoryLabels[stop.place.category]}</p><div className="planner-stop-edit"><label>Hari<select value={stop.date} onChange={(event) => updateStop(stop.key, { date: event.target.value })}>{dates.map((option) => <option key={option} value={option}>{option}</option>)}</select></label><label>Mulai<input type="time" value={stop.start} onChange={(event) => updateStop(stop.key, { start: event.target.value })} /></label><label>Selesai<input type="time" value={stop.end} onChange={(event) => updateStop(stop.key, { end: event.target.value })} /></label></div><label className="form-label">Catatan<input className="form-input" value={stop.notes} onChange={(event) => updateStop(stop.key, { notes: event.target.value })} placeholder="Opsional" /></label></div><div className="planner-stop-actions"><button aria-label={"Pindah " + stop.place.name + " ke atas"} disabled={index === 0} onClick={() => moveStop(index, -1)}><ArrowUp size={16} /></button><button aria-label={"Pindah " + stop.place.name + " ke bawah"} disabled={index === stops.length - 1} onClick={() => moveStop(index, 1)}><ArrowDown size={16} /></button><button aria-label={"Hapus " + stop.place.name} onClick={() => setStops((current) => current.filter((item) => item.key !== stop.key))}><Trash2 size={16} /></button></div></article>; })}{!stops.some((stop) => stop.date === date) && <p className="planner-day-empty">Belum ada aktivitas.</p>}</section>)}{catalog.some((place) => !stops.some((stop) => stop.key === identity(place))) && <label className="form-label">Tambah tempat lain<select className="form-input" value="" onChange={(event) => { const place = catalog.find((item) => identity(item) === event.target.value); if (place) addPlace(place); }}><option value="">Pilih tempat</option>{catalog.filter((place) => !stops.some((stop) => stop.key === identity(place))).map((place) => <option key={identity(place)} value={identity(place)}>{place.name}</option>)}</select></label>}</section>}
    {step === 5 && <section className="planner-form-panel"><h2>Periksa perjalanan</h2><p>Periksa rencana sebelum menyimpannya ke akun Anda.</p><dl className="planner-review"><div><dt>Perjalanan</dt><dd>{title}</dd></div><div><dt>Tujuan</dt><dd>{[city, country].filter(Boolean).join(", ")}</dd></div><div><dt>Tanggal</dt><dd>{startDate} – {endDate}</dd></div><div><dt>Peserta</dt><dd>{travelers} orang · {travelTypeLabels[travelType]}</dd></div><div><dt>Tempat pilihan</dt><dd>{stops.length} tempat</dd></div></dl>{dates.map((date) => <div key={date} className="planner-review-day"><h3>{date}</h3>{stops.filter((stop) => stop.date === date).map((stop) => <p key={stop.key}>{stop.start ? stop.start + " · " : ""}{stop.place.name}{stop.notes ? " — " + stop.notes : ""}</p>)}</div>)}{!token && <p className="planner-note">Masuk diperlukan untuk menyimpan perjalanan. Draf tetap tersedia di tab ini.</p>}{saveMutation.isError && <p className="error-text" role="alert">{saveMutation.error.message}</p>}</section>}
    {error && <p className="error-text" role="alert">{error}</p>}
    <div className="planner-nav">{step > 1 ? <button className="button outline" onClick={() => { setError(""); setStep(step - 1); }}><ArrowLeft size={16} /> Kembali</button> : <span />}{step < 5 ? <button className="button primary" onClick={next}>Lanjutkan <ArrowRight size={16} /></button> : <button className="button primary" disabled={saveMutation.isPending} onClick={() => { if (!token) { router.push("/login"); return; } saveMutation.mutate(); }}>{saveMutation.isPending ? "Menyimpan..." : token ? "Simpan perjalanan" : "Masuk untuk menyimpan"} <ArrowRight size={16} /></button>}</div>
  </div><aside className="planner-aside"><div className="aside-card"><h2>Ringkasan draf</h2><p>{title || "Perjalanan baru"}</p><p>{city || "Kota belum dipilih"}{country ? ", " + country : ""}</p><p>{startDate} – {endDate}</p><p>{stops.length} tempat dipilih</p></div></aside></div>;
}




