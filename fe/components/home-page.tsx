"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays } from "lucide-react";
import { getDestinations, getHotels, getMosques, getRestaurants, listTrips } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import { LoadingState, PlaceCard } from "@/components/common";
import { Footer, Header } from "@/components/layout";

export function HomePage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const destinations = useQuery({ queryKey: ["destinations"], queryFn: () => getDestinations({ page: 1, page_size: 6 }) });
  const restaurants = useQuery({ queryKey: ["restaurants"], queryFn: () => getRestaurants({ page: 1, page_size: 3 }) });
  const hotels = useQuery({ queryKey: ["hotels"], queryFn: () => getHotels({ page: 1, page_size: 3 }) });
  const mosques = useQuery({ queryKey: ["mosques"], queryFn: () => getMosques({ page: 1, page_size: 3 }) });
  const trips = useQuery({ queryKey: ["trips", user?.id], queryFn: () => listTrips(token!), enabled: Boolean(token && user) });
  const nextTrip = [...(trips.data ?? [])].filter((trip) => trip.end_date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
  const friendly = [...(restaurants.data ?? []).slice(0, 1), ...(hotels.data ?? []).slice(0, 1), ...(mosques.data ?? []).slice(0, 1)];
  return <>
    <Header />
    <main className="home-dashboard">
      <section className="home-welcome">
        <div className="home-welcome-copy"><span className="home-kicker">PERJALANAN RAMAH MUSLIM</span><h1>{user?.name ? `Selamat datang, ${user.name.split(" ")[0]}.` : "Jelajahi tempat. Susun perjalanan."}</h1><p>Temukan destinasi, restoran, dan tempat salat untuk perjalanan Anda.</p></div>
        <Link href="/planner" className="button primary">Buat perjalanan <ArrowRight size={17} /></Link>
      </section>
      <div className={`home-columns${token && user ? "" : " single"}`}><section className="home-section" aria-labelledby="dest-title"><div className="section-heading"><div><h2 id="dest-title">Destinasi</h2></div><Link href="/destinations" className="text-link">Lihat semua <ArrowRight size={16} /></Link></div>{destinations.isLoading ? <LoadingState count={3} /> : destinations.isError ? <div role="alert">Destinasi belum dapat dimuat. <button className="button outline" onClick={() => void destinations.refetch()}>Coba lagi</button></div> : destinations.data?.length ? <div className="destination-grid">{destinations.data.slice(0, 3).map((place) => <PlaceCard key={place.id || place.name} place={place} />)}</div> : <p>Belum ada destinasi yang tersedia.</p>}</section>
      {token && user && <section className="home-section upcoming-section" aria-labelledby="upcoming-title"><h2 id="upcoming-title">Perjalanan berikutnya</h2>{trips.isLoading ? <p role="status">Memuat perjalanan...</p> : trips.isError ? <div role="alert">Perjalanan belum dapat dimuat. <button className="button outline" onClick={() => void trips.refetch()}>Coba lagi</button></div> : nextTrip ? <div className="upcoming-trip"><span className="trip-status">{nextTrip.status === "active" ? "Sedang berlangsung" : "Mendatang"}</span><h3>{nextTrip.title}</h3><p><CalendarDays size={16} /> {nextTrip.start_date} – {nextTrip.end_date}</p><Link href={`/trips/${nextTrip.id}`} className="button outline">Lihat perjalanan <ArrowRight size={16} /></Link></div> : <div className="home-empty"><CalendarDays size={28} /><p>Belum ada perjalanan mendatang.</p><Link href="/trips" className="text-link">Lihat perjalanan</Link></div>}</section>}</div>
      <section className="home-section" aria-labelledby="friendly-title"><div className="section-heading"><div><h2 id="friendly-title">Restoran, hotel, dan tempat salat</h2></div></div>{[restaurants, hotels, mosques].some((query) => query.isLoading) ? <LoadingState count={3} /> : friendly.length ? <div className="destination-grid">{friendly.map((place) => <PlaceCard key={place.category + place.id + place.name} place={place} />)}</div> : [restaurants, hotels, mosques].some((query) => query.isError) ? <div role="alert" className="home-empty"><p>Tempat belum dapat dimuat.</p><button className="button outline" onClick={() => { void Promise.all([restaurants.refetch(), hotels.refetch(), mosques.refetch()]); }}>Coba lagi</button></div> : <div className="home-empty"><p>Belum ada tempat yang tersedia.</p><div className="home-inline-links"><Link href="/restaurants">Restoran</Link><Link href="/hotels">Hotel</Link><Link href="/mosques">Masjid</Link></div></div>}</section>
    </main>
    <Footer />
  </>;
}
