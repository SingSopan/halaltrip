import { BedDouble, CalendarDays, Compass, Landmark, MapPin, TrainFront, Utensils } from "lucide-react";
import type { ItineraryInput } from "@/src/types/api";
import { formatDay } from "@/src/lib/itinerary-draft";

export function TripOverview({ start, end, items }: { start: string; end: string; items: ItineraryInput[] }) {
  const groups = [
    { label: "Destinasi", icon: MapPin, count: items.filter(i => i.place_type === "destination").length },
    { label: "Hotel", icon: BedDouble, count: items.filter(i => i.place_type === "hotel").length },
    { label: "Transportasi", icon: TrainFront, count: items.filter(i => i.transport_mode).length },
    { label: "Kuliner", icon: Utensils, count: items.filter(i => i.place_type === "restaurant").length },
    { label: "Masjid", icon: Landmark, count: items.filter(i => i.place_type === "mosque").length },
    { label: "Aktivitas lain", icon: Compass, count: items.filter(i => i.place_type === "custom_activity" && !i.transport_mode).length },
  ];
  const dateFormat = { day: "numeric", month: "short", year: "numeric" } as const;
  return <aside className="rundown-overview" aria-label="Ringkasan itinerary">
    <h2>Ringkasan perjalanan</h2>
    <p><CalendarDays size={16} />{formatDay(start, dateFormat)} – {formatDay(end, dateFormat)}</p>
    <dl>{groups.map(({ label, icon: Icon, count }) => <div key={label}>
      <dt><Icon aria-hidden="true" size={18} />{label}</dt><dd>{count}</dd>
    </div>)}</dl>
  </aside>;
}
