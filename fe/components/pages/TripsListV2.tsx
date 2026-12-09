"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BookOpen, CalendarDays, MapPin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PlacePhoto } from "@/components/itinerary/PlaceCards";
import { cityCover, tripCity } from "@/src/lib/trip-presentation";
import { formatDay, localDate } from "@/src/lib/itinerary-draft";
import { deleteTrip, listTrips } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { Trip } from "@/src/types/api";

const labels = { all: "Semua", planning: "Direncanakan", upcoming: "Mendatang", active: "Berlangsung", completed: "Selesai", cancelled: "Dibatalkan" };
type Tab = keyof typeof labels;
function category(trip: Trip, today: string): Exclude<Tab, "all"> {
  if (trip.status === "cancelled") return "cancelled";
  if (trip.status === "completed" || trip.end_date < today) return "completed";
  if (trip.start_date <= today && trip.end_date >= today) return "active";
  return trip.status === "planning" ? "planning" : "upcoming";
}

export function TripsListV2() {
  const { token, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("nearest");
  const query = useQuery({ queryKey: ["trips", user?.id], queryFn: () => listTrips(token!), enabled: Boolean(token && user) });
  const remove = useMutation({
    mutationFn: (id: string) => deleteTrip(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trips", user?.id] }),
  });
  const trips = query.data || [];
  const today = localDate();
  const visible = trips.filter((trip) => (tab === "all" || category(trip, today) === tab) && (trip.title + " " + tripCity(trip.notes)).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .sort((a, b) => sort === "newest" ? b.created_at.localeCompare(a.created_at) : Math.abs(Date.parse(a.start_date) - Date.parse(today)) - Math.abs(Date.parse(b.start_date) - Date.parse(today)));
  return <div className="folio journal">
    <header className="journal-head"><div><h1>Perjalanan saya</h1><p>Susun itinerary baru atau buka kembali jadwal perjalanan Anda.</p></div>
      <Link href="/planner" className="button primary"><Plus size={18} /> Rencanakan perjalanan</Link>
    </header>
    <section className="journal-library" aria-labelledby="collection-heading">
      <div className="journal-heading"><h2 id="collection-heading">Koleksi perjalanan</h2>{token && query.isSuccess && <span>{trips.length} perjalanan</span>}</div>
      {!token || (query.isSuccess && !trips.length) ? <div className="journal-empty">
        <div className="journal-book" aria-hidden="true"><BookOpen size={46} strokeWidth={1.1} /></div>
        <div><h3>{token ? "Mulai perjalanan pertama Anda" : "Simpan rencana perjalanan Anda"}</h3>
          <p>{token ? "Pilih kota dan gaya bepergian. Itinerary yang Anda simpan akan muncul di sini." : "Masuk untuk membuka koleksi itinerary yang tersimpan di akun Anda."}</p>
          <Link className="folio-text" href={token ? "/planner" : "/login"}>{token ? "Buat itinerary" : "Masuk ke akun"} <ArrowRight size={16} /></Link>
        </div>
      </div> : query.isLoading ? <p className="folio-notice" role="status">Memuat perjalanan…</p> : query.isError ? <div className="folio-notice" role="alert"><p>{query.error.message}</p><button className="folio-text" onClick={() => void query.refetch()}>Coba lagi</button></div> : <>
        <div className="archive-layout">
        <aside className="archive-filters" aria-label="Pencarian dan filter perjalanan">
        <h3>Temukan perjalanan</h3>
        <div className="journal-tools">
          <label className="journal-search"><Search size={18} /><input type="search" aria-label="Cari perjalanan atau kota" placeholder="Cari perjalanan atau kota…" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <label className="folio-field">Urutan<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="nearest">Tanggal terdekat</option><option value="newest">Terbaru dibuat</option></select></label>
        </div>
        <nav className="journal-filters" aria-label="Filter status perjalanan">{(Object.keys(labels) as Tab[]).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{labels[t]}<span>{t === "all" ? trips.length : trips.filter((trip) => category(trip, today) === t).length}</span></button>)}</nav>
        </aside>
        <div className="archive-results"><p className="folio-hint" role="status">Menampilkan {visible.length} dari {trips.length} perjalanan</p>
        {remove.isError && <p className="folio-error" role="alert">{remove.error.message}</p>}
        {visible.length ? <ul className="journey-grid">{visible.map((trip) => <li className="journey-card" key={trip.id}>
          <Link href={"/trips/" + trip.id} className="journey-cover" aria-label={"Buka " + trip.title}><PlacePhoto src={cityCover(tripCity(trip.notes))} name={tripCity(trip.notes) || trip.title} /><span className="journal-status" data-status={category(trip, today)}>{labels[category(trip, today)]}</span></Link>
          <div className="journey-card-body"><div className="journal-trip"><span className="journey-location"><MapPin size={14} />{tripCity(trip.notes) || "Rencana perjalanan"}</span><h3><Link href={"/trips/" + trip.id}>{trip.title}</Link></h3>
            <p><CalendarDays size={15} />{formatDay(trip.start_date, { day: "numeric", month: "short", year: "numeric" })} – {formatDay(trip.end_date, { day: "numeric", month: "short", year: "numeric" })}</p>
            {trip.origin && <p>Berangkat dari {trip.origin}</p>}
            <span className="journey-duration">{Math.max(1, Math.round((Date.parse(trip.end_date) - Date.parse(trip.start_date)) / 86400000) + 1)} hari perjalanan</span>
          </div>
          <Link href={"/trips/" + trip.id} className="button outline journey-open">Lihat jadwal harian <ArrowRight size={16} /></Link><div className="journal-links"><Link href={"/itinerary/" + trip.id} className="folio-text"><Pencil size={14} />Kelola jadwal</Link>
            <button className="folio-icon" aria-label={"Hapus " + trip.title} disabled={remove.isPending} onClick={() => { if (window.confirm("Hapus perjalanan dan seluruh aktivitasnya?")) remove.mutate(trip.id); }}><Trash2 size={16} /></button></div></div>
        </li>)}</ul> : <div className="folio-notice"><p>Tidak ada perjalanan yang cocok dengan pencarian ini.</p><button className="folio-text" onClick={() => { setSearch(""); setTab("all"); }}>Hapus filter</button></div>}
        </div></div>
      </>}
    </section>
  </div>;
}

