"use client";

import Link from "next/link";
import Image from "next/image";
import { HomeTripSearch } from "./home-trip-search";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BedDouble, CalendarDays, Compass, Landmark, Utensils } from "lucide-react";
import { getDestinations, getHotels, getMosques, getRestaurants, listTrips } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import { LoadingState, PlaceCard } from "@/components/common";
import { Footer, Header } from "@/components/layout";
import { FeaturedCarousel, MuslimJourney, TravelGallery } from "@/components/home-visuals";

const categories = [
  { href: "/destinations", label: "Wisata", icon: Compass, description: "Tempat untuk dijelajahi" },
  { href: "/restaurants", label: "Tempat makan", icon: Utensils, description: "Restoran dan kuliner lokal" },
  { href: "/hotels", label: "Hotel", icon: BedDouble, description: "Tempat untuk menginap" },
  { href: "/mosques", label: "Tempat religi", icon: Landmark, description: "Ruang untuk beribadah" },
];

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
    <main className="travel-home">
      <section className="discovery-intro" aria-labelledby="travel-hero-title">
        <Image className="discovery-hero-photo" src="/travel/istanbul-ferry.jpg" alt="Traveler berkerudung merah melihat feri di Istanbul" fill sizes="100vw" priority />
        <div className="discovery-hero-overlay" aria-hidden="true" />
        <div className="discovery-intro-content">
          <h1 id="travel-hero-title">Ke mana perjalanan<br />membawa Anda?</h1>
          <p>Susun perjalanan dengan tempat wisata, pilihan makan, dan waktu untuk beribadah.</p>
          <HomeTripSearch />
        </div>
        <a className="discovery-photo-credit" href="https://www.pexels.com/photo/back-view-of-woman-in-hijab-on-sea-shore-in-istanbul-19918629/" target="_blank" rel="noopener noreferrer">Foto: Altan Kendirci / Pexels</a>
      </section>
      <div className="travel-content">
        <nav className="travel-categories" aria-label="Jelajahi berdasarkan kategori">
          {categories.map(({ href, label, icon: Icon, description }) => <Link href={href} key={href} className="travel-category"><span className="travel-category-icon"><Icon size={24} strokeWidth={1.9} aria-hidden="true" /></span><span><strong>{label}</strong><small>{description}</small></span><ArrowRight size={18} aria-hidden="true" /></Link>)}
        </nav>
        <FeaturedCarousel />
        <MuslimJourney />
        <section className="travel-section" aria-labelledby="dest-title">
          <div className="travel-section-head"><div><h2 id="dest-title">Temukan tempat berikutnya</h2><p>Inspirasi destinasi untuk mulai merencanakan perjalanan.</p></div><Link href="/destinations" className="travel-all-link">Lihat semua destinasi <ArrowRight size={17} /></Link></div>
          {destinations.isLoading ? <LoadingState count={3} /> : destinations.isError ? <div className="travel-message" role="alert">Destinasi belum dapat dimuat. <button onClick={() => void destinations.refetch()}>Coba lagi</button></div> : destinations.data?.length ? <div className="destination-grid">{destinations.data.slice(0, 3).map((place) => <PlaceCard key={place.id || place.name} place={place} />)}</div> : <div className="travel-message">Belum ada destinasi yang tersedia. <Link href="/map">Jelajahi peta <ArrowRight size={16} /></Link></div>}
        </section>
        <TravelGallery />
        <section className="travel-plan-banner" aria-labelledby="plan-banner-title"><div><h2 id="plan-banner-title">Semua rencana perjalanan, di satu tempat.</h2><p>Pilih destinasi, atur tanggal, dan susun tempat yang ingin dikunjungi.</p></div><Link href="/planner" className="travel-plan-button">Buat perjalanan <ArrowRight size={18} /></Link></section>
        <section className="travel-section" aria-labelledby="friendly-title"><div className="travel-section-head"><div><h2 id="friendly-title">Tempat yang membantu perjalanan Anda</h2><p>Cari restoran, hotel, dan masjid di sekitar tujuan Anda.</p></div><Link href="/restaurants" className="travel-all-link">Jelajahi tempat <ArrowRight size={17} /></Link></div>
          {[restaurants, hotels, mosques].some((query) => query.isLoading) ? <LoadingState count={3} /> : friendly.length ? <div className="destination-grid">{friendly.map((place) => <PlaceCard key={place.category + place.id + place.name} place={place} />)}</div> : [restaurants, hotels, mosques].some((query) => query.isError) ? <div className="travel-message" role="alert">Tempat belum dapat dimuat. <button onClick={() => { void Promise.all([restaurants.refetch(), hotels.refetch(), mosques.refetch()]); }}>Coba lagi</button></div> : <div className="travel-message">Belum ada tempat yang tersedia. <Link href="/restaurants">Lihat restoran <ArrowRight size={16} /></Link></div>}
        </section>
        {token && user && <section className="travel-section travel-upcoming" aria-labelledby="upcoming-title"><div className="travel-section-head"><div><h2 id="upcoming-title">Perjalanan Anda</h2><p>Lanjutkan rencana yang sudah dibuat.</p></div><Link href="/trips" className="travel-all-link">Semua perjalanan <ArrowRight size={17} /></Link></div>{trips.isLoading ? <p role="status">Memuat perjalanan...</p> : trips.isError ? <div role="alert" className="travel-message">Perjalanan belum dapat dimuat. <button onClick={() => void trips.refetch()}>Coba lagi</button></div> : nextTrip ? <div className="travel-next-trip"><div><span>{nextTrip.status === "active" ? "Sedang berlangsung" : "Mendatang"}</span><h3>{nextTrip.title}</h3><p><CalendarDays size={16} /> {nextTrip.start_date} – {nextTrip.end_date}</p></div><Link href={`/trips/${nextTrip.id}`}>Lihat perjalanan <ArrowRight size={17} /></Link></div> : <div className="travel-message">Belum ada perjalanan mendatang. <Link href="/planner">Buat perjalanan <ArrowRight size={16} /></Link></div>}</section>}
      </div>
    </main>
    <Footer />
  </>;
}
