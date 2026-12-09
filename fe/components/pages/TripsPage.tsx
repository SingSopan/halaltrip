"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmptyState } from "@/components/common";
import { TripCard } from "@/components/trip/TripCard";
import { useAuthStore } from "@/src/stores/use-auth-store";
import { deleteTrip as removeTrip, getTrip, listItinerary, listTrips, updateTrip } from "@/src/services";
import type { TripStatus } from "@/src/types/api";
import { tripStatusLabels } from "@/src/lib/trip-status";
import { PageIntro } from "./PageIntro";
import { NotFoundPage as NotFound } from "./NotFoundPage";
import { SavedSchedule } from "@/components/itinerary/SavedSchedule";
import { TripWorkspace, tripSectionUrl, useTripDay } from "@/components/itinerary/TripWorkspace";

export function TripsPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const tripsQuery = useQuery({ queryKey: ["trips", user?.id], queryFn: () => listTrips(token!), enabled: Boolean(token && user) });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => removeTrip(token!, id),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["trips", user?.id] }),
  });

  const trips = tripsQuery.data ?? [];
  return <>
    <PageIntro title="Perjalanan" />
    {!token ? <EmptyState title="Masuk untuk melihat perjalanan" action={<Link href="/login" className="button primary">Masuk atau daftar</Link>} /> : tripsQuery.isLoading ? <p aria-live="polite">Memuat perjalanan...</p> : tripsQuery.isError ? <div className="empty-state"><h3>Perjalanan belum dapat dimuat</h3><p>{tripsQuery.error.message}</p><button className="button outline" onClick={() => void tripsQuery.refetch()}>Coba lagi</button></div> : <>
      <div className="trips-toolbar"><h2>Perjalanan <span>{trips.length}</span></h2><Link href="/planner" className="button primary"><Plus size={16} /> Buat perjalanan</Link></div>
      {deleteMutation.isError && <p className="error-text" role="alert">{deleteMutation.error.message}</p>}
      {trips.length ? <div className="trip-grid">{trips.map((trip) => <TripCard key={trip.id} trip={trip} deleting={deleteMutation.isPending && deleteMutation.variables === trip.id} onDelete={() => deleteMutation.mutate(trip.id)} />)}</div> : <EmptyState title="Belum ada perjalanan" description="Mulai rencanakan perjalanan pertama Anda." action={<Link href="/planner" className="button primary">Rencanakan perjalanan</Link>} />}
    </>}
  </>;
}

export function TripDetail({ id }: { id: string }) {
  const router = useRouter();
  const isEditing = useSearchParams().get("view") === "edit";
  const [notice, setNotice] = useState("");
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const tripQuery = useQuery({ queryKey: ["trip", user?.id, id], queryFn: () => getTrip(token!, id), enabled: Boolean(token && user && id) });
  const itineraryQuery = useQuery({ queryKey: ["itinerary", user?.id, id], queryFn: () => listItinerary(token!, id), enabled: Boolean(token && user && id) });
  const [form, setForm] = useState<{ title: string; start_date: string; end_date: string; origin: string; notes: string; status: TripStatus } | null>(null);
  const { dates, day, selectDay } = useTripDay(tripQuery.data, itineraryQuery.data ?? []);
  const original = tripQuery.data;
  const values = form ?? (original && {
    title: original.title, start_date: original.start_date, end_date: original.end_date,
    origin: original.origin || "", notes: original.notes || "", status: original.status,
  });
  const dirty = Boolean(original && form && Object.entries(form).some(([key, value]) => value !== (original[key as keyof typeof original] ?? "")));
  useEffect(() => {
    if (!dirty || !isEditing) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, isEditing]);
  const updateMutation = useMutation({
    mutationFn: () => updateTrip(token!, id, values!),
    onSuccess: async (trip) => { await queryClient.setQueryData(["trip", user?.id, id], trip); await queryClient.invalidateQueries({ queryKey: ["trips", user?.id] }); setForm(null); setNotice("Perubahan perjalanan disimpan."); router.replace(tripSectionUrl(id, "schedule", day), { scroll: false }); },
  });
  const deleteMutation = useMutation({
    mutationFn: () => removeTrip(token!, id),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["trips", user?.id] }); router.push("/trips"); },
  });

  if (!token) return <EmptyState title="Masuk untuk melihat perjalanan" action={<Link href="/login" className="button primary">Masuk</Link>} />;
  if (tripQuery.isLoading) return <p aria-live="polite">Memuat perjalanan...</p>;
  if (tripQuery.isError) return <div className="empty-state"><h3>Perjalanan tidak dapat dimuat</h3><p>{tripQuery.error.message}</p><button className="button outline" onClick={() => void tripQuery.refetch()}>Coba lagi</button><Link href="/trips" className="back-link">Kembali ke perjalanan</Link></div>;
  const trip = tripQuery.data;
  if (!trip) return <NotFound />;
  if (!values) return <NotFound />;
  const busy = updateMutation.isPending || deleteMutation.isPending;
  function canLeave() {
    return !busy && (!isEditing || !dirty || window.confirm("Buang perubahan perjalanan yang belum disimpan?"));
  }
  function resetEditor() {
    setForm(null);
    setNotice("");
    updateMutation.reset();
  }
  return <TripWorkspace trip={trip} items={itineraryQuery.data} section={isEditing ? "details" : "schedule"} day={day}
    canLeave={() => { if (!canLeave()) return false; resetEditor(); return true; }}>
    {isEditing ? <form className="journey-settings" onSubmit={event => { event.preventDefault(); updateMutation.mutate(); }}>
      <h2>Edit perjalanan</h2>
      <fieldset disabled={busy} className="activity-fields">
        <label className="folio-field">Nama perjalanan<input required maxLength={160} value={values.title} onChange={e => setForm({ ...values, title: e.target.value })} /></label>
        <div className="folio-pair">
          <label className="folio-field">Tanggal berangkat<input required type="date" value={values.start_date} onChange={e => setForm({ ...values, start_date: e.target.value })} /></label>
          <label className="folio-field">Tanggal pulang<input required type="date" min={values.start_date} value={values.end_date} onChange={e => setForm({ ...values, end_date: e.target.value })} /></label>
        </div>
        <div className="folio-pair">
          <label className="folio-field">Berangkat dari<input value={values.origin} placeholder="Kota asal" onChange={e => setForm({ ...values, origin: e.target.value })} /></label>
          <label className="folio-field">Status perjalanan<select value={values.status} onChange={e => setForm({ ...values, status: e.target.value as TripStatus })}>{Object.entries(tripStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <label className="folio-field">Catatan perjalanan<textarea rows={3} value={values.notes} onChange={e => setForm({ ...values, notes: e.target.value })} /></label>
        {updateMutation.isError && <p className="folio-error" role="alert">{updateMutation.error.message}</p>}
        <div className="journey-form-actions">
          <button className="button outline" type="button" onClick={() => { if (canLeave()) { resetEditor(); router.replace(tripSectionUrl(id, "schedule", day), { scroll: false }); } }}>Batal</button>
          <button className="button primary" disabled={!dirty || !values.title.trim()}>{updateMutation.isPending ? "Menyimpan…" : "Simpan perubahan"}</button>
        </div>
      </fieldset>
      <div className="journey-delete"><button type="button" disabled={busy} onClick={() => { if (window.confirm("Hapus perjalanan ini beserta seluruh aktivitasnya?")) deleteMutation.mutate(); }}><Trash2 size={15} />Hapus perjalanan</button></div>
      {deleteMutation.isError && <p className="folio-error" role="alert">{deleteMutation.error.message}</p>}
    </form> : <>
      {notice && <p className="folio-notice" role="status">{notice}</p>}
      {itineraryQuery.isLoading ? <p role="status">Memuat aktivitas…</p> : itineraryQuery.isError ? <div role="alert"><p>Aktivitas belum dapat dimuat.</p><button className="button outline" onClick={() => void itineraryQuery.refetch()}>Coba lagi</button></div> :
        <SavedSchedule items={itineraryQuery.data ?? []} tripId={id} dates={dates} day={day} onSelect={selectDay} />}
    </>}
  </TripWorkspace>;
}
