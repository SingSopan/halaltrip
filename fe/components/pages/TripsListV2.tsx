"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { EmptyState } from "@/components/common";
import { TripCard } from "@/components/trip/TripCard";
import { deleteTrip, listTrips } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { Trip } from "@/src/types/api";

type Tab = "all" | "upcoming" | "active" | "completed" | "planning";
const tabs: { value: Tab; label: string }[] = [
  { value: "all", label: "Semua" }, { value: "upcoming", label: "Mendatang" },
  { value: "active", label: "Sedang berlangsung" }, { value: "completed", label: "Selesai" },
  { value: "planning", label: "Dalam perencanaan" },
];
function category(trip: Trip, today: string): Tab {
  if (trip.status === "completed" || trip.end_date < today) return "completed";
  if (trip.status === "active" || (trip.start_date <= today && trip.end_date >= today)) return "active";
  if (trip.status === "planning") return "planning";
  return "upcoming";
}
export function TripsListV2() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"nearest" | "newest">("nearest");
  const query = useQuery({ queryKey: ["trips", user?.id], queryFn: () => listTrips(token!), enabled: Boolean(token && user) });
  const remove = useMutation({ mutationFn: (id: string) => deleteTrip(token!, id), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["trips", user?.id] }); } });
  const today = new Date().toISOString().slice(0, 10);
  const trips = useMemo(() => query.data ?? [], [query.data]);
  const counts = useMemo(() => ({
    all: trips.length, upcoming: trips.filter((trip) => category(trip, today) === "upcoming").length,
    active: trips.filter((trip) => category(trip, today) === "active").length,
    completed: trips.filter((trip) => category(trip, today) === "completed").length,
    planning: trips.filter((trip) => category(trip, today) === "planning").length,
  }), [trips, today]);
  const visible = useMemo(() => trips.filter((trip) => (tab === "all" || category(trip, today) === tab) && trip.title.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => sort === "nearest" ? a.start_date.localeCompare(b.start_date) : b.created_at.localeCompare(a.created_at)), [trips, tab, today, search, sort]);
  return <>
    <div className="trips-page-head"><h1>Perjalanan</h1>{Boolean(token && user && trips.length) && <Link href="/planner" className="button primary"><Plus size={17} /> Buat perjalanan</Link>}</div>
    {!token ? <EmptyState title="Masuk untuk melihat perjalanan" action={<Link href="/login" className="button primary">Masuk atau daftar</Link>} /> : query.isLoading ? <p role="status">Memuat perjalanan...</p> : query.isError ? <div className="empty-state" role="alert"><h2>Perjalanan belum dapat dimuat</h2><p>{query.error.message}</p><button className="button outline" onClick={() => void query.refetch()}>Coba lagi</button></div> : <>
      {trips.length > 0 && <div className="trip-list-controls">
        <label className="trip-search"><Search size={17} /><input type="search" placeholder="Cari perjalanan" aria-label="Cari perjalanan" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label>Status <select value={tab} onChange={(event) => { const next = tabs.find((item) => item.value === event.target.value); if (next) setTab(next.value); }}>{tabs.map((item) => <option key={item.value} value={item.value}>{item.label} ({counts[item.value]})</option>)}</select></label><label>Urutkan <select value={sort} onChange={(event) => setSort(event.target.value as "nearest" | "newest")}><option value="nearest">Tanggal terdekat</option><option value="newest">Terbaru dibuat</option></select></label></div>}
      {remove.isError && <p className="error-text" role="alert">{remove.error.message}</p>}
      {visible.length ? <div className="trip-grid">{visible.map((trip) => <TripCard key={trip.id} trip={trip} deleting={remove.isPending && remove.variables === trip.id} onDelete={() => remove.mutate(trip.id)} />)}</div> : <EmptyState title={trips.length ? "Tidak ada perjalanan yang cocok" : "Belum ada perjalanan"} description={trips.length ? "Coba kata kunci atau status lain." : "Mulai rencanakan perjalanan pertama Anda."} action={trips.length ? <button className="button outline" onClick={() => { setSearch(""); setTab("all"); }}>Hapus filter</button> : <Link href="/planner" className="button primary">Buat perjalanan pertama</Link>} />}
    </>}
  </>;
}

