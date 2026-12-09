"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createItineraryItem, deleteItineraryItem, getTrip, listItinerary, listPlaces, reorderItinerary, updateItineraryItem } from "@/src/services";
import type { PlaceKind } from "@/src/services/catalog";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { ItineraryInput, ItineraryItem } from "@/src/types/api";
import { EmptyState } from "@/components/common";
import { DayHeading, TripWorkspace, useTripDay } from "@/components/itinerary/TripWorkspace";
import { ActivityFields } from "@/components/itinerary/ActivityFields";
import { PlacePicker, StopCard } from "@/components/itinerary/PlaceCards";
import { placeItem } from "@/src/lib/itinerary-draft";
import { tripCity } from "@/src/lib/trip-presentation";

const blankItem: ItineraryInput = { title: "", place_type: "custom_activity" };

export function Itinerary({ id }: { id: string }) {
  const { token, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ItineraryInput>(blankItem);
  const [editing, setEditing] = useState<ItineraryItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [validation, setValidation] = useState("");
  const [notice, setNotice] = useState("");
  const tripQuery = useQuery({ queryKey: ["trip", user?.id, id], queryFn: () => getTrip(token!, id), enabled: Boolean(token && user && id) });
  const itemsQuery = useQuery({ queryKey: ["itinerary", user?.id, id], queryFn: () => listItinerary(token!, id), enabled: Boolean(token && user && id) });
  const city = tripCity(tripQuery.data?.notes);
  const catalog = useQuery({ queryKey: ["itinerary-choices", city], enabled: Boolean(token && choosing), staleTime: 300000, queryFn: async () => {
    const results = await Promise.allSettled((["destinations", "restaurants", "mosques", "hotels"] as PlaceKind[]).map((kind) => listPlaces(kind, { city, page_size: 100 })));
    if (results.every((r) => r.status === "rejected")) throw new Error("Pilihan tempat belum dapat dimuat. Silakan coba lagi.");
    return { places: results.flatMap((r) => r.status === "fulfilled" ? r.value.items : []), partial: results.some((r) => r.status === "rejected") };
  } });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["itinerary", user?.id, id] });
  const addMutation = useMutation({ mutationFn: (input: ItineraryInput) => createItineraryItem(token!, id, input), onSuccess: async (created) => { selectDay(created.scheduled_date || ""); setAdding(false); setChoosing(false); setForm(blankItem); setNotice("Aktivitas ditambahkan ke perjalanan."); await refresh(); } });
  const editMutation = useMutation({ mutationFn: () => updateItineraryItem(token!, id, editing!.id, editing!), onSuccess: async () => { selectDay(editing?.scheduled_date || ""); setEditing(null); setChoosing(false); setNotice("Perubahan aktivitas disimpan."); await refresh(); } });
  const deleteMutation = useMutation({ mutationFn: (itemId: string) => deleteItineraryItem(token!, id, itemId), onSuccess: async () => { setNotice("Aktivitas dihapus."); await refresh(); } });
  const orderMutation = useMutation({ mutationFn: (ids: string[]) => reorderItinerary(token!, id, ids), onSuccess: refresh });
  const busy = addMutation.isPending || editMutation.isPending || deleteMutation.isPending || orderMutation.isPending;
  const trip = tripQuery.data;
  const all = [...(itemsQuery.data || [])].sort((a, b) => a.sequence - b.sequence);
  const { dates, day, selectDay } = useTripDay(trip, all);
  const visible = all.filter((i) => (i.scheduled_date || "") === day);
  const dirty = editing ? JSON.stringify(editing) !== JSON.stringify(all.find((i) => i.id === editing.id)) : adding && JSON.stringify(form) !== JSON.stringify({ ...blankItem, scheduled_date: day });
  function canLeaveEditor() { return !dirty || window.confirm("Perubahan belum disimpan. Buang perubahan dan lanjutkan?"); }
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function submit(event: FormEvent, edit: boolean) {
    event.preventDefault();
    const value = edit ? editing! : form;
    if (!value.title.trim()) { setValidation("Isi nama aktivitas terlebih dahulu."); return; }
    if (Boolean(value.start_time) !== Boolean(value.end_time)) { setValidation("Isi jam mulai dan selesai, atau kosongkan keduanya."); return; }
    if (value.start_time && value.end_time && value.start_time.slice(0, 5) >= value.end_time.slice(0, 5)) { setValidation("Jam selesai harus setelah jam mulai."); return; }
    setValidation("");
    if (edit) editMutation.mutate();
    else addMutation.mutate(Object.fromEntries(Object.entries(form).filter(([, value]) => value !== "")) as ItineraryInput);
  }
  function moveItem(item: ItineraryItem, other: ItineraryItem) {
    const reordered = [...all];
    const a = reordered.findIndex((i) => i.id === item.id), b = reordered.findIndex((i) => i.id === other.id);
    [reordered[a], reordered[b]] = [reordered[b], reordered[a]];
    orderMutation.mutate(reordered.map((item) => item.id));
  }
  function beginActivity(kind: "activity" | "hotel" | "transport") {
    if (!canLeaveEditor()) return;
    setEditing(null);
    setAdding(true);
    setChoosing(kind !== "transport");
    setValidation("");
    setNotice("");
    const value: ItineraryInput = { ...blankItem, scheduled_date: day };
    if (kind === "hotel") value.place_type = "hotel";
    if (kind === "transport") value.transport_mode = "Kereta";
    setForm(value);
  }
  function picker(edit: boolean) {
    if (!choosing) return null;
    return catalog.isFetching ? <p role="status" className="folio-hint">Memuat pilihan tempat…</p> : catalog.isError ? <div className="folio-notice" role="alert"><p>{catalog.error.message}</p><button type="button" className="folio-text" onClick={() => void catalog.refetch()}>Coba lagi</button></div> : <>{catalog.data?.partial && <p className="folio-hint">Sebagian kategori belum tersedia. Pilihan yang berhasil dimuat ditampilkan di bawah.</p>}<PlacePicker title={city ? "Jelajahi " + city : "Pilih destinasi Anda"} places={!edit && form.place_type === "hotel" ? (catalog.data?.places || []).filter(p => p.category === "Hotel") : catalog.data?.places || []} selected={edit ? editing?.external_place_id : form.external_place_id} onSelect={(place) => {
      const selection = { ...placeItem(place), external_place_id: place.id || "", description: place.description || place.address || "" };
      if (edit) setEditing({ ...editing!, ...selection }); else setForm({ ...form, ...selection });
      setChoosing(false);
    }} /></>;
  }

  if (!token) return <EmptyState title="Masuk untuk mengelola jadwal" action={<Link href="/login" className="button primary">Masuk</Link>} />;
  if (tripQuery.isLoading || itemsQuery.isLoading) return <p role="status">Memuat jadwal perjalanan…</p>;
  if (tripQuery.isError || itemsQuery.isError) return <div className="empty-state"><h3>Jadwal tidak dapat dimuat</h3><p>{(tripQuery.error ?? itemsQuery.error)?.message}</p><button className="button outline" onClick={() => { void tripQuery.refetch(); void itemsQuery.refetch(); }}>Coba lagi</button><Link href="/trips" className="back-link">Kembali ke perjalanan</Link></div>;

  if (!trip) return <EmptyState title="Perjalanan tidak ditemukan" action={<Link href="/trips" className="button outline">Perjalanan saya</Link>} />;
  return <TripWorkspace trip={trip} items={all} section="manage" day={day} canLeave={() => !busy && canLeaveEditor()}>
    <DayHeading dates={dates} day={day} items={all} disabled={busy} onSelect={date => {
      if (date === day || !canLeaveEditor()) return;
      selectDay(date);
      setEditing(null);
      setAdding(false);
      setChoosing(false);
      setValidation("");
      setNotice("");
    }} />
    <div className="rundown-add" aria-label="Tambahkan ke jadwal">
      <button className="button primary" disabled={busy} onClick={() => beginActivity("activity")}><Plus size={15} />Tambah aktivitas</button>
      <button className="button outline" disabled={busy} onClick={() => beginActivity("hotel")}><Plus size={15} />Hotel</button>
      <button className="button outline" disabled={busy} onClick={() => beginActivity("transport")}><Plus size={15} />Transportasi</button>
    </div>
    {dirty && <p className="folio-hint" role="status">Ada perubahan yang belum disimpan. Gunakan tombol simpan di bawah editor.</p>}
    {notice && <p className="folio-notice" role="status">{notice}</p>}
    {adding && <form className="activity-editor" onSubmit={(e) => submit(e, false)}><fieldset disabled={busy}><h2>{form.place_type === "hotel" ? "Tambah hotel" : form.transport_mode ? "Tambah transportasi" : "Tambah aktivitas"}</h2><p className="folio-hint">Pilih tempat bergambar atau tulis aktivitas Anda sendiri.</p><button type="button" className="folio-text" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>{choosing ? "Tutup pilihan tempat" : "Pilih tempat bergambar"}</button>{picker(false)}<ActivityFields value={form} onChange={setForm} start={trip?.start_date} end={trip?.end_date} /><div className="folio-actions"><button type="button" className="button outline" onClick={() => { if (!canLeaveEditor()) return; setAdding(false); setChoosing(false); }}>Batal</button><button className="button primary">{addMutation.isPending ? "Menyimpan…" : "Tambahkan ke jadwal"}</button></div>{(validation || addMutation.isError) && <p className="folio-error" role="alert">{validation || addMutation.error?.message}</p>}</fieldset></form>}
    <ol className="schedule-cards">{visible.map((item, index) => <li key={item.id}><StopCard item={editing?.id === item.id ? editing : item} actions={<><span className="folio-hint">Aktivitas {index + 1}</span><div className="schedule-controls"><button className="folio-icon" aria-label={"Naikkan " + item.title} disabled={!index || busy || Boolean(editing)} onClick={() => moveItem(item, visible[index - 1])}><ArrowUp size={16} /></button><button className="folio-icon" aria-label={"Turunkan " + item.title} disabled={index === visible.length - 1 || busy || Boolean(editing)} onClick={() => moveItem(item, visible[index + 1])}><ArrowDown size={16} /></button><button className="folio-text" aria-label={"Edit " + item.title} disabled={busy} onClick={() => { if (editing?.id === item.id || !canLeaveEditor()) return; setEditing(item); setAdding(false); setChoosing(false); setValidation(""); setNotice(""); }}><Pencil size={15} />Edit</button><button className="folio-icon" aria-label={"Hapus " + item.title} disabled={busy} onClick={() => { if (window.confirm("Hapus aktivitas “" + item.title + "” dari perjalanan?")) deleteMutation.mutate(item.id); }}><Trash2 size={16} /></button></div></>}>
      {editing?.id === item.id && <form className="folio-edit" onSubmit={(e) => submit(e, true)}><fieldset disabled={busy}><button type="button" className="button outline" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>Ganti tempat dari pilihan</button>{picker(true)}<ActivityFields value={editing} onChange={(value) => setEditing({ ...editing, ...value })} start={trip?.start_date} end={trip?.end_date} /><div className="folio-actions"><button type="button" className="button outline" onClick={() => { if (!canLeaveEditor()) return; setEditing(null); setChoosing(false); }}>Batal</button><button className="button primary">{editMutation.isPending ? "Menyimpan…" : "Simpan perubahan"}</button></div>{(validation || editMutation.isError) && <p className="folio-error" role="alert">{validation || editMutation.error?.message}</p>}</fieldset></form>}
    </StopCard></li>)}</ol>
    {!visible.length && !adding && <div className="folio-notice"><h3>Belum ada aktivitas untuk hari ini</h3><p>Tambahkan tempat wisata, kuliner, tempat salat, atau waktu istirahat.</p></div>}
    {(orderMutation.isError || deleteMutation.isError) && <p className="folio-error" role="alert">{orderMutation.error?.message || deleteMutation.error?.message}</p>}
  </TripWorkspace>;
}
