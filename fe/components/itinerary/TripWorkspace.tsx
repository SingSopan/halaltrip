"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, CalendarDays, List, MapPin, Pencil, Settings2 } from "lucide-react";
import { formatDay, tripDates } from "@/src/lib/itinerary-draft";
import { tripStatusLabels } from "@/src/lib/trip-status";
import type { Trip, ItineraryItem } from "@/src/types/api";
import { TripOverview } from "./TripOverview";

type Section = "schedule" | "manage" | "details";
const sections = [
  { id: "schedule", label: "Jadwal harian", icon: List },
  { id: "manage", label: "Kelola jadwal", icon: Settings2 },
  { id: "details", label: "Edit perjalanan", icon: Pencil },
] as const;

export function tripSectionUrl(id: string, section: Section, day: string) {
  const params = new URLSearchParams({ day: day || "unscheduled" });
  if (section === "details") params.set("view", "edit");
  return (section === "manage" ? "/itinerary/" : "/trips/") + encodeURIComponent(id) + "?" + params;
}

export function useTripDay(trip: Trip | undefined, items: ItineraryItem[]) {
  const params = useSearchParams();
  const scheduled = trip ? tripDates(trip.start_date, trip.end_date) : [];
  if (trip && !scheduled.length) scheduled.push(trip.start_date);
  const dates = [...new Set([...scheduled, ...items.map(i => i.scheduled_date || "")])].sort();
  const raw = params.get("day");
  const requested = raw === "unscheduled" ? "" : raw;
  const day = requested !== null && dates.includes(requested) ? requested : trip?.start_date || "";
  function selectDay(value: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("day", value || "unscheduled");
    window.history.replaceState(null, "", url);
  }
  return { dates, day, selectDay };
}

export function TripWorkspace({ trip, items, section, day, children, canLeave }: {
  trip: Trip; items?: ItineraryItem[]; section: Section; day: string; children: ReactNode; canLeave?: () => boolean;
}) {
  const dateFormat = { day: "numeric", month: "short", year: "numeric" } as const;
  return <div className="folio journey-workspace">
    <Link href="/trips" className="folio-back" onNavigate={e => { if (canLeave && !canLeave()) e.preventDefault(); }}><ArrowLeft size={16} />Perjalanan saya</Link>
    <header className="journey-header">
      <h1>{trip.title}</h1>
      <div className="journey-facts"><span className="trip-detail-status">{tripStatusLabels[trip.status]}</span>
        <span><CalendarDays size={16} />{formatDay(trip.start_date, dateFormat)} – {formatDay(trip.end_date, dateFormat)}</span>
        {trip.origin && <span><MapPin size={16} />Dari {trip.origin}</span>}
      </div>
    </header>
    <nav className="journey-sections" aria-label="Menu perjalanan">
      {sections.map(({ id, label, icon: Icon }) => <Link key={id} scroll={false}
        href={tripSectionUrl(trip.id, id, day)} aria-current={section === id ? "page" : undefined}
        onNavigate={e => { if (id === section || (canLeave && !canLeave())) e.preventDefault(); }}>
        <Icon size={16} aria-hidden="true" />{label}
      </Link>)}
    </nav>
    <div className="rundown-layout">
      <div className="journey-sidebar">{items ? <TripOverview start={trip.start_date} end={trip.end_date} items={items} /> : <p className="folio-hint">Ringkasan aktivitas belum tersedia.</p>}
        {trip.notes && <details className="journey-notes"><summary>Catatan perjalanan</summary><p>{trip.notes}</p></details>}
      </div>
      <section className="rundown-day journey-panel">{children}</section>
    </div>
  </div>;
}

export function DayHeading({ dates, day, items, onSelect, disabled = false }: {
  dates: string[]; day: string; items: ItineraryItem[]; onSelect: (date: string) => void; disabled?: boolean;
}) {
  const count = items.filter(i => (i.scheduled_date || "") === day).length;
  return <>
    <nav className="folio-days" aria-label="Pilih hari perjalanan">
      {dates.map(date => <button key={date} type="button" disabled={disabled} aria-current={date === day ? "date" : undefined} onClick={() => onSelect(date)}>
        {date ? formatDay(date, { weekday: "short", day: "numeric", month: "short" }) : "Tanpa tanggal"}
      </button>)}
    </nav>
    <div className="journey-day-heading"><h2>{day ? formatDay(day, { weekday: "long", day: "numeric", month: "long" }) : "Belum dijadwalkan"}</h2><span>{count} aktivitas</span></div>
  </>;
}
