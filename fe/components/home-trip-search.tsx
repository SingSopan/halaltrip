"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, MapPin, Search } from "lucide-react";
import { tripDates } from "@/src/lib/itinerary-draft";

export function HomeTripSearch() {
  const [planning, setPlanning] = useState(true);
  const [city, setCity] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");

  return <div className="home-trip-search">
    <div className="home-search-modes" role="group" aria-label="Jenis pencarian">
      <button type="button" aria-pressed={planning} onClick={() => { setPlanning(true); setError(""); }}>Rencanakan perjalanan</button>
      <button type="button" aria-pressed={!planning} onClick={() => { setPlanning(false); setError(""); }}>Cari destinasi</button>
    </div>
    <form action={planning ? "/planner" : "/destinations"} method="get" onSubmit={(event) => {
      if (planning && start && !tripDates(start, end).length) {
        event.preventDefault();
        setError("Pilih rentang perjalanan antara 1 dan 30 hari.");
      }
    }}>
      <label><span>{planning ? <MapPin size={15} /> : <Search size={15} />}{planning ? "Kota tujuan" : "Nama tempat atau kota"}</span>
        <input name={planning ? "city" : "q"} maxLength={100} value={city} onChange={(e) => setCity(e.target.value)} placeholder={planning ? "Mau ke mana?" : "Cari destinasi…"} />
      </label>
      {planning && <>
        <label><span><CalendarDays size={15} />Berangkat</span><input type="date" name="startDate" value={start} required={Boolean(end)} onChange={(e) => { setStart(e.target.value); if (end && end < e.target.value) setEnd(e.target.value); setError(""); }} /></label>
        <label><span><CalendarDays size={15} />Pulang</span><input type="date" name="endDate" value={end} min={start} required={Boolean(start)} onChange={(e) => { setEnd(e.target.value); setError(""); }} /></label>
      </>}
      <button className="button primary" type="submit">{planning ? "Susun itinerary" : "Cari tempat"}<ArrowRight size={17} /></button>
    </form>
    {error && <p className="home-date-error" role="alert">{error}</p>}
  </div>;
}
