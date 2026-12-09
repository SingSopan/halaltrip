"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Compass, MapPin, Route, UserRound } from "lucide-react";
import { DraftSchedule } from "@/components/itinerary/DraftSchedule";
import { TripOverview } from "@/components/itinerary/TripOverview";
import { TripPreferences } from "@/components/itinerary/TripPreferences";
import { activityLabels, formatDay, generatePlan, interestLabels, localDate, placeItem, travelLabels, tripDates, type Plan, type Settings } from "@/src/lib/itinerary-draft";
import { createTrip, getDestinations, getHotels, getMosques, getRestaurants, recommendDestinations } from "@/src/services";
import { normalizeProviderDestination } from "@/src/services/recommendations";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { Place } from "@/src/types/place";
import type { TravelType } from "@/src/types/api";

const storageKey = "halaltrip-planner-draft-v3";
const legacyKey = "halaltrip-planner-draft-v2";
type Initial = { city?: string; startDate?: string; endDate?: string; travelType?: string };
type Draft = { settings: Settings; plan: Plan | null; review: boolean; preferred?: Place };
function initialDraft(initial?: Initial): Draft {
  const travelType = Object.hasOwn(travelLabels, initial?.travelType ?? "") ? initial!.travelType as TravelType : "Solo";
  return { settings: {
    city: initial?.city || "", country: "", startDate: initial?.startDate || localDate(7), endDate: initial?.endDate || localDate(9),
    travelers: travelType === "Solo" ? 1 : 2, travelType, activity: "Exploration", interests: ["culture"],
  }, plan: null, review: false };
}
function restoreDraft(initial?: Initial): Draft {
  const draft = initialDraft(initial);
  const pending = sessionStorage.getItem("halaltrip-planner-selected-place");
  if (pending) {
    draft.preferred = JSON.parse(pending);
    draft.settings.city = draft.preferred?.city || draft.settings.city;
    return draft;
  }
  const raw = sessionStorage.getItem(storageKey);
  if (raw) {
    const saved = JSON.parse(raw) as Draft;
    if (saved.settings && (!initial?.city || initial.city === saved.settings.city) &&
      (!initial?.startDate || initial.startDate === saved.settings.startDate) &&
      (!initial?.endDate || initial.endDate === saved.settings.endDate) &&
      (!initial?.travelType || initial.travelType === saved.settings.travelType)) return saved;
  }
  const legacy = sessionStorage.getItem(legacyKey);
  if (legacy && !initial?.city) {
    const old = JSON.parse(legacy);
    const settings: Settings = { ...draft.settings, city: old.city, country: old.country, startDate: old.startDate, endDate: old.endDate,
      travelType: old.travelType, travelers: old.travelers, activity: old.activity, interests: old.selectedInterests || [] };
    const plan = old.stops?.length && tripDates(settings.startDate, settings.endDate).length ? {
      settings, title: old.title || "Perjalanan ke " + settings.city, catalog: old.catalog || [],
      items: old.stops.map((s: { key: string; place: Place; date: string; start: string; end: string; notes: string }) => ({
        ...placeItem(s.place), key: s.key, scheduled_date: s.date >= settings.startDate && s.date <= settings.endDate ? s.date : settings.startDate, start_time: s.start, end_time: s.end, notes: s.notes,
      })),
    } : null;
    return { settings, plan, review: Boolean(plan) };
  }
  return draft;
}

export function PlannerV2({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token, user } = useAuthStore();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(initial));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const saved = useRef(false);
  const { city, startDate, endDate, travelType } = initial || {};
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const restored = restoreDraft({ city, startDate, endDate, travelType });
        setDraft(restored);
      } catch { setDraft(initialDraft({ city, startDate, endDate, travelType })); }
      setLoaded(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [city, startDate, endDate, travelType]);
  useEffect(() => {
    if (!loaded || saved.current) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(draft));
      sessionStorage.removeItem(legacyKey);
      sessionStorage.removeItem("halaltrip-planner-selected-place");
    } catch {
      const timer = window.setTimeout(() => setStorageAvailable(false), 0);
      return () => clearTimeout(timer);
    }
  }, [draft, loaded]);
  const { settings, plan } = draft;
  const review = Boolean(draft.review && plan);
  const summary = review && plan ? plan.settings : settings;
  const dates = tripDates(summary.startDate, summary.endDate);
  function focusHeading() { requestAnimationFrame(() => heading.current?.focus()); }
  const generate = useMutation({
    mutationFn: async () => {
      const filter = { city: settings.city.trim(), country: settings.country.trim(), page_size: 100 };
      const recommendations = recommendDestinations(filter.city, { interests: settings.interests, activity: settings.activity, travel_type: settings.travelType, top_n: 10 }, token)
        .then((options) => options.flatMap((option) => { const p = normalizeProviderDestination(option.raw); return p ? [p] : []; }));
      const results = await Promise.allSettled([recommendations, getDestinations(filter), getRestaurants(filter), getMosques(filter), getHotels(filter)]);
      const places = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
      return generatePlan({ ...settings, city: filter.city, country: filter.country }, places, draft.preferred);
    },
    onSuccess: (generated) => {
      setDraft((d) => ({ ...d, settings: generated.settings, plan: generated, review: true }));
      focusHeading();
    },
  });
  const save = useMutation({
    mutationFn: async (p: Plan) => {
      const s = p.settings;
      return createTrip(token!, {
        title: p.title.trim(), start_date: s.startDate, end_date: s.endDate, status: "planning",
        notes: ["Tujuan: " + [s.city, s.country].filter(Boolean).join(", "), travelLabels[s.travelType] + " (" + s.travelers + " orang)", activityLabels[s.activity], s.interests.map((i) => interestLabels[i]).join(", ")].filter(Boolean).join(" · "),
        itinerary_items: p.items.toSorted((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)).map((item) => ({
          title: item.title.trim(), place_type: item.place_type, description: item.description, external_place_id: item.external_place_id,
          scheduled_date: item.scheduled_date, start_time: item.start_time || undefined, end_time: item.end_time || undefined, transport_mode: item.transport_mode || undefined, notes: item.notes,
        })),
      });
    },
    onSuccess: (trip) => {
      saved.current = true;
      try { sessionStorage.removeItem(storageKey); } catch { /* The server has saved the trip. */ }
      void queryClient.invalidateQueries({ queryKey: ["trips", user?.id] });
      router.push("/trips/" + trip.id);
    },
  });
  const busy = generate.isPending || save.isPending || save.isSuccess || !loaded;
  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (busy) return;
    if (!review || !plan) {
      if (!settings.city.trim() || !dates.length) { setError("Isi kota tujuan dan pilih durasi 1–30 hari."); return; }
      if (plan && !window.confirm("Susun ulang itinerary? Jadwal dan perubahan pada draf sebelumnya akan diganti.")) return;
      generate.mutate();
      return;
    }
    if (!plan.title.trim() || !plan.items.length) { setError("Isi nama perjalanan dan tambahkan minimal satu aktivitas."); return; }
    const invalid = plan.items.find((i) => !i.title.trim() || Boolean(i.start_time) !== Boolean(i.end_time) || (i.start_time && i.end_time && i.start_time >= i.end_time));
    if (invalid) {
      setError("Periksa aktivitas pada " + invalid.scheduled_date + ". Isi nama aktivitas dan sepasang jam mulai–selesai yang berurutan, atau kosongkan kedua jam.");
      return;
    }
    if (!token) {
      if (!storageAvailable) { setError("Izinkan penyimpanan sesi browser agar draf dapat dibawa saat masuk."); return; }
      router.push("/login?lanjut=planner");
    } else save.mutate(plan);
  }
  return <div className="folio tour-planner">
    <Link href="/trips" className="folio-back"><ArrowLeft size={16} /> Perjalanan saya</Link>
      <header className="folio-heading">
        <h1 ref={heading} tabIndex={-1}>{review ? "Itinerary Anda" : "Rencanakan perjalanan"}</h1>
        <p>{review ? "Sesuaikan aktivitas, waktu, dan catatan sebelum menyimpan perjalanan." : "Pilih tujuan dan gaya bepergian Anda untuk mendapatkan saran itinerary harian."}</p>
      </header>
    <div className="folio-layout"><div className="folio-work">
      <ol className="folio-steps" aria-label="Tahap perencanaan">
        <li aria-current={!review ? "step" : undefined}><span>{review ? <Check size={13} /> : "1"}</span>Atur perjalanan</li>
        <li aria-current={review ? "step" : undefined}><span>2</span>Tinjau & simpan</li>
      </ol>
      <form onSubmit={submit}><fieldset disabled={busy} className="folio-body">
        {review && plan ? <DraftSchedule plan={plan} onChange={(p) => { setDraft({ ...draft, plan: p }); setError(""); }} /> : <TripPreferences settings={settings} token={token} onChange={(s) => { setDraft({ ...draft, settings: s }); setError(""); }} />}
        {review && plan && !plan.catalog.length && <p className="folio-notice">Tempat spesifik untuk {plan.settings.city} belum tersedia. Jadwal ini berisi ide aktivitas yang bisa Anda sesuaikan.</p>}
        {!storageAvailable && <p className="folio-notice">Draf hanya tersedia selama halaman ini terbuka.</p>}
        {(error || generate.isError || save.isError) && <p role="alert" className="folio-error">{error || generate.error?.message || save.error?.message}</p>}
        <div className="folio-actions">
          {plan && <button className="folio-text" type="button" onClick={() => {
            setDraft({ ...draft, review: !review, settings: plan.settings }); setError(""); save.reset(); generate.reset(); focusHeading();
          }}><ArrowLeft size={15} />{review ? "Ubah preferensi" : "Kembali ke jadwal"}</button>}
          <button className="button primary" type="submit" disabled={busy}>
            {generate.isPending ? "Menyusun itinerary…" : save.isPending || save.isSuccess ? "Menyimpan…" : review ? token ? "Simpan perjalanan" : "Masuk untuk menyimpan" : plan ? "Susun ulang itinerary" : "Buat itinerary"}<ArrowRight size={17} />
          </button>
        </div>
      </fieldset></form>
    </div>{review && plan ? <TripOverview start={plan.settings.startDate} end={plan.settings.endDate} items={plan.items} /> : <aside className="folio-ticket" aria-label="Ringkasan perjalanan">
      <div className="ticket-landscape" aria-hidden="true" />
      <div className="folio-ticket-top"><span>Ringkasan perjalanan</span><Compass size={28} strokeWidth={1.4} /></div>
      <MapPin size={23} /><h2>{summary.city.trim() || "Tujuan Anda"}</h2>
      <p>{summary.country || (summary.city ? "Kota tujuan" : "Pilih kota tujuan Anda")}</p>
      <dl><div><dt><CalendarDays size={16} /> Tanggal</dt><dd>{dates.length ? formatDay(dates[0], { day: "numeric", month: "short" }) + " – " + formatDay(dates[dates.length - 1], { day: "numeric", month: "short", year: "numeric" }) : "Belum lengkap"}</dd></div>
      <div><dt><UserRound size={16} /> Peserta</dt><dd>{travelLabels[summary.travelType]} · {summary.travelers} orang</dd></div>
      <div><dt><Route size={16} /> Ritme</dt><dd>{activityLabels[summary.activity]}</dd></div></dl>
      <div className="folio-ticket-foot"><strong>{dates.length || "—"} <small>hari</small></strong>{review && plan && <span>{plan.items.length} aktivitas</span>}</div>
    </aside>}</div>
  </div>;
}

