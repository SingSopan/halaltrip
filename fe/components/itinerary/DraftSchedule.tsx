"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { formatDay, placeItem, placeTypes, tripDates, type DraftItem, type Plan } from "@/src/lib/itinerary-draft";
import { PlacePicker, StopCard } from "./PlaceCards";
import type { Place } from "@/src/types/place";
import type { ItineraryInput } from "@/src/types/api";

export function DraftSchedule({ plan, onChange }: { plan: Plan; onChange: (plan: Plan) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | "add" | null>(null);
  const [day, setDay] = useState(plan.settings.startDate);
  const dates = tripDates(plan.settings.startDate, plan.settings.endDate);
  const visible = plan.items.filter((item) => item.scheduled_date === day);
  function patch(key: string, values: Partial<DraftItem>) {
    onChange({ ...plan, items: plan.items.map((item) => item.key === key ? { ...item, ...values } : item) });
  }
  function add(place?: Place, preset?: ItineraryInput) {
    const key = crypto.randomUUID();
    const item = preset ?? (place ? placeItem(place) : { title: "", place_type: "custom_activity" as const });
    setChoosing(null);
    onChange({ ...plan, items: [...plan.items, { ...item, scheduled_date: day, key }] });
    setEditing(key);
  }
  function move(item: DraftItem, other: DraftItem) {
    const items = [...plan.items];
    const a = items.indexOf(item), b = items.indexOf(other);
    [items[a], items[b]] = [items[b], items[a]];
    onChange({ ...plan, items });
  }
  return <section className="folio-sheet">
    <label className="folio-field">Nama perjalanan<input required maxLength={160} value={plan.title} onChange={(e) => onChange({ ...plan, title: e.target.value })} /></label>
    <nav className="folio-days" aria-label="Pilih hari perjalanan">
      {dates.map((date, i) => <button key={date} type="button" aria-current={date === day ? "date" : undefined} onClick={() => { setDay(date); setEditing(null); }}>Hari {i + 1}<small>{formatDay(date, { day: "numeric", month: "short" })}</small></button>)}
    </nav>
    <h2>{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
    <p className="folio-hint">{visible.length} aktivitas · Semua jam dapat disesuaikan.</p>
    <ol className="schedule-cards">
      {visible.map((item, index) => <li key={item.key}>
        <StopCard item={item} place={plan.catalog.find((p) => placeTypes[p.category] === item.place_type && (item.external_place_id ? p.id === item.external_place_id : p.name === item.title))} actions={<><span className="folio-hint">Aktivitas {index + 1}</span><button type="button" className="folio-text" aria-label={"Edit " + (item.title || "aktivitas baru")} aria-expanded={editing === item.key} onClick={() => { setEditing(editing === item.key ? null : item.key); setChoosing(null); }}><Pencil size={15} />Edit aktivitas</button></>}>
          {editing === item.key && <div className="folio-edit">
            <label className="folio-field">Moda transportasi<input maxLength={80} placeholder="Misalnya, kereta atau bus" value={item.transport_mode || ""} onChange={(e) => patch(item.key, { transport_mode: e.target.value })} /></label>
            <button type="button" className="button outline" aria-expanded={choosing === item.key} onClick={() => setChoosing(choosing === item.key ? null : item.key)}>Ganti tempat dari rekomendasi</button>
            {choosing === item.key && <PlacePicker places={plan.catalog} selected={item.external_place_id} title="Tempat pengganti" onSelect={(place) => { patch(item.key, { ...placeItem(place), scheduled_date: item.scheduled_date }); setChoosing(null); }} />}
            <label className="folio-field">Nama aktivitas<input value={item.title} maxLength={200} onChange={(e) => patch(item.key, { title: e.target.value })} /></label>
            <div className="folio-pair">
              <label className="folio-field">Mulai<input type="time" value={item.start_time || ""} onChange={(e) => patch(item.key, { start_time: e.target.value })} /></label>
              <label className="folio-field">Selesai<input type="time" value={item.end_time || ""} onChange={(e) => patch(item.key, { end_time: e.target.value })} /></label>
            </div>
            <label className="folio-field">Hari aktivitas<select value={day} onChange={(e) => { patch(item.key, { scheduled_date: e.target.value }); setDay(e.target.value); }}>{dates.map((date, i) => <option key={date} value={date}>Hari {i + 1} · {date}</option>)}</select></label>
            <label className="folio-field">Deskripsi singkat<textarea rows={2} maxLength={3000} value={item.description || ""} onChange={(e) => patch(item.key, { description: e.target.value })} /></label>
            <label className="folio-field">Catatan<textarea rows={2} maxLength={3000} value={item.notes || ""} onChange={(e) => patch(item.key, { notes: e.target.value })} /></label>
            {item.external_place_id && item.place_type !== "custom_activity" && <Link className="folio-text" target="_blank" href={"/" + item.place_type + "s/" + encodeURIComponent(item.external_place_id)}>Lihat detail tempat</Link>}
            <div className="folio-edit-actions">
              <button type="button" className="folio-icon" disabled={!index} aria-label="Naikkan urutan" onClick={() => move(item, visible[index - 1])}><ArrowUp size={16} /></button>
              <button type="button" className="folio-icon" disabled={index === visible.length - 1} aria-label="Turunkan urutan" onClick={() => move(item, visible[index + 1])}><ArrowDown size={16} /></button>
              <button type="button" className="folio-icon" aria-label={"Hapus " + item.title} onClick={() => onChange({ ...plan, items: plan.items.filter((stop) => stop.key !== item.key) })}><Trash2 size={16} /></button>
              <button type="button" className="folio-text" onClick={() => setEditing(null)}>Tutup editor</button>
            </div>
          </div>}
        </StopCard>
      </li>)}
    </ol>
    {!visible.length && <p className="folio-hint">Hari ini masih kosong. Tambahkan aktivitas pertama Anda.</p>}
    <div className="folio-add">
      <button type="button" className="button outline" onClick={() => add(undefined, { title: "", place_type: "hotel" })}><Plus size={15} />Hotel</button>
      <button type="button" className="button outline" onClick={() => add(undefined, { title: "", place_type: "custom_activity", transport_mode: "Kereta" })}><Plus size={15} />Transportasi</button>
      <button type="button" className="button outline" onClick={() => add()}><Plus size={16} /> Tambah aktivitas</button>
      {plan.catalog.length > 0 && <button type="button" className="button outline" aria-expanded={choosing === "add"} onClick={() => setChoosing(choosing === "add" ? null : "add")}>Pilih tempat bergambar</button>}
    </div>
    {choosing === "add" && <PlacePicker places={plan.catalog} onSelect={(place) => { add(place); setChoosing(null); }} />}
  </section>;
}

