import type { ItineraryInput } from "@/src/types/api";
import { itineraryPlaceTypeLabels } from "@/components/pages/itinerary-labels";

export function ActivityFields({ value, onChange, start, end }: { value: ItineraryInput; onChange: (value: ItineraryInput) => void; start?: string; end?: string }) {
  function patch(update: Partial<ItineraryInput>) { onChange({ ...value, ...update }); }
  return <div className="activity-fields">
    <label className="folio-field">Nama aktivitas<input required maxLength={200} value={value.title} onChange={(e) => patch({ title: e.target.value })} /></label>
    <div className="folio-pair"><label className="folio-field">Jenis aktivitas<select value={value.place_type} onChange={(e) => patch({ place_type: e.target.value as ItineraryInput["place_type"], external_place_id: "" })}>{Object.entries(itineraryPlaceTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="folio-field">Tanggal<input type="date" min={start} max={end} value={value.scheduled_date || ""} onChange={(e) => patch({ scheduled_date: e.target.value })} /></label></div>
    <div className="folio-pair"><label className="folio-field">Mulai<input type="time" value={value.start_time?.slice(0, 5) || ""} onChange={(e) => patch({ start_time: e.target.value })} /></label><label className="folio-field">Selesai<input type="time" value={value.end_time?.slice(0, 5) || ""} onChange={(e) => patch({ end_time: e.target.value })} /></label></div>
    <label className="folio-field">Deskripsi singkat<textarea rows={2} maxLength={3000} value={value.description || ""} onChange={(e) => patch({ description: e.target.value })} /></label>
    <label className="folio-field">Moda transportasi<input maxLength={80} list="itinerary-transport-modes" placeholder="Misalnya, jalan kaki atau kereta" value={value.transport_mode || ""} onChange={(e) => patch({ transport_mode: e.target.value })} /></label>
    <datalist id="itinerary-transport-modes">{["Kereta", "Bus", "Pesawat", "Feri", "Mobil", "Taksi", "Jalan kaki"].map(mode => <option key={mode} value={mode} />)}</datalist>
    <label className="folio-field">Catatan <small>Opsional</small><textarea rows={2} maxLength={3000} placeholder="Hal yang ingin Anda ingat" value={value.notes || ""} onChange={(e) => patch({ notes: e.target.value })} /></label>
  </div>;
}
