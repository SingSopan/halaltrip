import Link from "next/link";
import { CalendarDays, Trash2, ArrowRight } from "lucide-react";
import type { Trip } from "@/src/types/api";
import { tripStatusLabels } from "@/src/lib/trip-status";

export function TripCard(
  { trip, onDelete, deleting = false }:
  { trip: Trip; onDelete: () => void; deleting?: boolean }
) {
  const days = Math.round((new Date(trip.end_date + "T12:00:00").getTime() - new Date(trip.start_date + "T12:00:00").getTime()) / 86400000) + 1;
  return <article className="trip-card"><div className="trip-info">
    <span className="trip-status">{tripStatusLabels[trip.status]}</span>
    <h3><Link href={"/trips/" + trip.id}>{trip.title}</Link></h3>
    <p className="trip-card-date"><CalendarDays size={16} /> {trip.start_date} – {trip.end_date}{days > 0 ? " · " + days + " hari" : ""}</p>
    {trip.origin && <p className="trip-card-origin">Berangkat dari {trip.origin}</p>}
    <div className="trip-card-bottom"><Link href={"/trips/" + trip.id} className="text-link">{trip.status === "planning" ? "Lanjutkan perencanaan" : "Lihat detail"} <ArrowRight size={16} /></Link><button type="button" className="trip-delete" disabled={deleting} onClick={() => { if (window.confirm("Hapus perjalanan dan seluruh aktivitasnya?")) onDelete(); }}><Trash2 size={15} /> {deleting ? "Menghapus..." : "Hapus"}</button></div>
  </div></article>;
}
