"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock3, MapPin, Search, Compass, TrainFront, BedDouble, Landmark, Utensils } from "lucide-react";
import { getPlace } from "@/src/services";
import type { PlaceKind } from "@/src/services/catalog";
import type { Place } from "@/src/types/place";
import type { ItineraryInput } from "@/src/types/api";
import { itineraryPlaceTypeLabels } from "@/components/pages/itinerary-labels";

export function PlacePhoto({ src, name, credit }: { src?: string; name: string; credit?: string }) {
  const [failed, setFailed] = useState<string>();
  const valid = src && (/^https?:\/\//i.test(src) || (src.startsWith("/") && !src.startsWith("//")));
  return <div className="place-photo">{valid && failed !== src ? <Image src={src} alt={name} fill sizes="(max-width: 600px) 90vw, 320px" unoptimized onError={() => setFailed(src)} /> : <div className="place-photo-empty"><Compass size={30} strokeWidth={1.3} /><span>Foto belum tersedia</span></div>}{valid && failed !== src && credit && <span className="place-photo-credit">{credit}</span>}</div>;
}

export function StopCard({ item, place, children, actions }: { item: ItineraryInput; place?: Place; children?: ReactNode; actions?: ReactNode }) {
  const detail = useQuery({ queryKey: ["itinerary-place", item.place_type, item.external_place_id], queryFn: () => getPlace((item.place_type + "s") as PlaceKind, item.external_place_id!), enabled: !place && item.place_type !== "custom_activity" && Boolean(item.external_place_id), staleTime: 600000, retry: false });
  const destination = place || detail.data;
  const custom = item.place_type === "custom_activity";
  const Icon = custom && item.transport_mode ? TrainFront : ({ hotel: BedDouble, mosque: Landmark, restaurant: Utensils, destination: MapPin, custom_activity: Compass })[item.place_type];
  return <><span className="rundown-marker" aria-hidden="true"><Icon size={17} /></span><article className={"stop-card" + (custom ? " stop-card-custom" : "")}>
    <div className="stop-card-summary">{!custom && <PlacePhoto src={destination?.image} name={item.title} credit={destination?.image_attribution} />}
      <div className="stop-card-content"><span className="stop-card-type"><Icon size={16} aria-hidden="true" />{custom && item.transport_mode ? "Transportasi" : itineraryPlaceTypeLabels[item.place_type]}</span><h3>{item.title || "Aktivitas baru"}</h3>
        {destination?.city && <span className="stop-card-location"><MapPin size={14} />{destination.city}</span>}
        <p className="stop-card-description">{item.description || destination?.description || (custom ? "Atur waktu dan catatan aktivitas sesuai rencana Anda." : "Deskripsi tempat belum tersedia. Buka detail untuk informasi tempat.")}</p>
        {(item.start_time || item.end_time) && <span className="stop-card-time"><Clock3 size={14} />{item.start_time?.slice(0, 5) || "Belum diatur"}{item.end_time ? " – " + item.end_time.slice(0, 5) : ""}</span>}
        {item.transport_mode && <span className="stop-mode"><TrainFront size={14} />{item.transport_mode}</span>}
        {item.notes && <p className="stop-card-notes">{item.notes}</p>}
      </div>
    </div>{actions && <div className="stop-card-actions">{actions}</div>}{children}
  </article></>;
}

export function PlacePicker({ places, selected, onSelect, title = "Pilih tempat untuk perjalanan Anda" }: { places: Place[]; selected?: string | null; onSelect: (place: Place) => void; title?: string }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [limit, setLimit] = useState(6);
  const filtered = places.filter((p) => (category === "all" || p.category === category) && (p.name + " " + p.city).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <section className="place-picker"><h3>{title}</h3><p className="folio-hint">Pilih kartu untuk menambahkan atau mengganti tempat.</p>
    <div className="place-picker-tools"><label className="journal-search"><Search size={17} /><input type="search" aria-label="Cari tempat dalam pilihan" placeholder="Cari nama tempat…" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(6); }} /></label><label className="folio-field"><span className="sr-only">Jenis tempat</span><select value={category} onChange={(e) => { setCategory(e.target.value); setLimit(6); }}><option value="all">Semua tempat</option><option value="Destination">Wisata</option><option value="Restaurant">Kuliner</option><option value="Mosque">Masjid</option><option value="Hotel">Penginapan</option></select></label></div>
    <div className="place-choice-grid">{filtered.slice(0, limit).map((place, i) => <button type="button" className="place-choice" key={place.category + (place.id || place.name) + i} aria-pressed={Boolean(place.id && selected === place.id)} onClick={() => onSelect(place)}><PlacePhoto src={place.image} name={place.name} credit={place.image_attribution} /><span className="place-choice-copy"><span className="place-choice-location"><MapPin size={13} />{place.city || "Pilihan tempat"}{place.id && selected === place.id && <Check size={16} />}</span><strong>{place.name}</strong><span className="place-choice-description">{place.description || place.address || "Lihat informasi dan tambahkan ke perjalanan Anda."}</span><span className="place-choice-cta">{place.id && selected === place.id ? "Terpilih" : "Pilih tempat"}</span></span></button>)}</div>
    {!filtered.length && <p className="folio-notice">{places.length ? "Tidak ada tempat yang cocok. Coba nama atau kategori lain." : "Pilihan tempat belum tersedia. Anda tetap bisa menambahkan aktivitas sendiri."}</p>}
    {filtered.length > limit && <button type="button" className="folio-text" onClick={() => setLimit(limit + 6)}>Lihat lebih banyak ({filtered.length - limit})</button>}
  </section>;
}
