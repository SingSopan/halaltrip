"use client";

import Link from "next/link";
import type { ItineraryItem } from "@/src/types/api";
import { DayHeading, tripSectionUrl } from "./TripWorkspace";
import { StopCard } from "./PlaceCards";

export function SavedSchedule({ items, tripId, dates, day, onSelect }: {
  items: ItineraryItem[]; tripId: string; dates: string[]; day: string; onSelect: (date: string) => void;
}) {
  const visible = items.filter(i => (i.scheduled_date || "") === day).sort((a, b) => a.sequence - b.sequence);
  return <>
    <DayHeading dates={dates} day={day} items={items} onSelect={onSelect} />
    {visible.length ? <ol className="schedule-cards">
      {visible.map(item => <li key={item.id}><StopCard item={item} /></li>)}
    </ol> : <div className="journey-empty">
      <h3>Belum ada aktivitas untuk hari ini</h3>
      <Link className="button primary" href={tripSectionUrl(tripId, "manage", day)} scroll={false}>Kelola jadwal</Link>
    </div>}
  </>;
}
