"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BedDouble, Landmark, MapPin, Utensils } from "lucide-react";

const slides = [
  { title: "Di balik lengkung Istiqlal", place: "Jakarta", description: "Lihat detail mihrab dan ruang ibadah Masjid Istiqlal sebelum menjelajahi ibu kota.", image: "/travel/istiqlal-interior.jpg", alt: "Mihrab berhias kaligrafi di Masjid Istiqlal, Jakarta" },
  { title: "Menyusuri serambi Istanbul", place: "Istanbul", description: "Berjalan di antara deretan lengkung masjid dan beri ruang untuk singgah di sela perjalanan.", image: "/travel/istanbul-courtyard.jpg", alt: "Traveler berkerudung membawa ransel melewati serambi masjid di Istanbul" },
  { title: "Sepenggal hari di Madinah", place: "Madinah", description: "Menikmati pemandangan masjid dan pegunungan dari halaman bersama teman perjalanan.", image: "/travel/medina-visit.jpg", alt: "Dua wisatawan berkerudung mengambil foto di dekat masjid di Madinah" },
] as const;

const gallery = [
  { image: "/travel/lake-traveler.jpg", place: "Tepi danau", region: "Perjalanan alam", alt: "Pendaki berkerudung membawa ransel di tepi danau pegunungan" },
  { image: "/travel/istanbul-ferry.jpg", place: "Tepi selat", region: "Istanbul", alt: "Seorang traveler berkerudung melihat feri di Istanbul" },
  { image: "/travel/mountain-rest.jpg", place: "Jeda di pegunungan", region: "Jalur pendakian", alt: "Pendaki berkerudung duduk menghadap pegunungan" },
  { image: "/travel/istiqlal-interior.jpg", place: "Masjid Istiqlal", region: "Jakarta", alt: "Interior dan kaligrafi Masjid Istiqlal" },
] as const;

export function FeaturedCarousel() {
  const [active, setActive] = useState(0);
  const slide = slides[active];
  const select = (index: number) => setActive((index + slides.length) % slides.length);

  return (
    <section className="featured-carousel" aria-label="Inspirasi perjalanan" aria-roledescription="carousel">
      <div className="featured-main">
        <Image key={slide.image} src={slide.image} alt={slide.alt} fill sizes="(max-width: 720px) 100vw, 75vw" className="featured-image" />
        <div className="featured-shade" />
        <div className="featured-copy" aria-live="polite" aria-atomic="true">
          <span className="featured-place"><MapPin size={16} aria-hidden="true" /> {slide.place}</span>
          <h2>{slide.title}</h2>
          <p>{slide.description}</p>
          <Link href="/destinations">Jelajahi destinasi <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="featured-controls">
          <button type="button" aria-label="Foto sebelumnya" onClick={() => select(active - 1)}><ArrowLeft size={20} /></button>
          <span aria-label={`Foto ${active + 1} dari ${slides.length}`}>{String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
          <button type="button" aria-label="Foto berikutnya" onClick={() => select(active + 1)}><ArrowRight size={20} /></button>
        </div>
      </div>
      <div className="featured-thumbs" role="group" aria-label="Pilih foto">
        {slides.map((item, index) => <button key={item.image} type="button" className={index === active ? "is-active" : ""} aria-label={`Tampilkan foto ${item.place}`} aria-pressed={index === active} onClick={() => select(index)}>
          <Image src={item.image} alt="" fill sizes="(max-width: 720px) 30vw, 13vw" />
          <span>{item.place}</span>
        </button>)}
      </div>
    </section>
  );
}

export function TravelGallery() {
  return (
    <section className="travel-gallery" aria-labelledby="gallery-title">
      <div className="travel-section-head">
        <div><h2 id="gallery-title">Tempat yang layak masuk rencana</h2><p>Dari jalan setapak hingga ruang ibadah, temukan inspirasi untuk perjalanan Anda.</p></div>
        <Link href="/destinations" className="travel-all-link">Cari destinasi <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <div className="travel-gallery-grid">
        {gallery.map((item) => <figure key={item.place} className="travel-gallery-item">
          <Image src={item.image} alt={item.alt} fill sizes="(max-width: 720px) 90vw, (max-width: 950px) 48vw, 25vw" />
          <figcaption><strong>{item.place}</strong><span>{item.region}</span></figcaption>
        </figure>)}
      </div>
      <p className="travel-image-credit">Foto inspirasi: <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer">Pexels</a>. Ketersediaan tempat dapat dilihat di direktori.</p>
    </section>
  );
}

export function MuslimJourney() {
  return (
    <section className="muslim-journey" aria-labelledby="muslim-journey-title">
      <div className="muslim-journey-visual">
        <div className="muslim-journey-ornament" aria-hidden="true">
          <Image src="/travel/islamic-tiles.jpg" alt="" fill sizes="180px" />
        </div>
        <figure className="muslim-journey-photo">
          <Image src="/travel/mosque-courtyard.jpg" alt="Kubah, menara, dan deretan lengkung pada arsitektur masjid" fill sizes="(max-width: 720px) 85vw, 40vw" />
          <figcaption><Landmark size={15} aria-hidden="true" /> Ruang untuk singgah dan beribadah</figcaption>
        </figure>
      </div>
      <div className="muslim-journey-copy">
        <h2 id="muslim-journey-title">Jelajahi dunia.<br />Tetap dekat dengan kebutuhan Anda.</h2>
        <p>Lengkapi rencana perjalanan dengan tempat makan, tempat salat, dan penginapan yang sesuai.</p>
        <div className="muslim-journey-links">
          <Link href="/restaurants"><Utensils size={21} aria-hidden="true" /><span><strong>Pilihan makan untuk perjalanan Anda</strong><small>Lihat restoran dan informasi status halalnya.</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/mosques"><Landmark size={21} aria-hidden="true" /><span><strong>Temukan masjid & tempat salat</strong><small>Cek lokasi serta fasilitas yang tersedia.</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/hotels"><BedDouble size={21} aria-hidden="true" /><span><strong>Tempat beristirahat</strong><small>Jelajahi hotel dan fasilitas ramah Muslim.</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <p className="muslim-journey-credit">Foto: <a href="https://www.pexels.com/photo/mosque-architecture-sighting-17218730/" target="_blank" rel="noopener noreferrer">Madtur</a> · Ornamen: <a href="https://www.pexels.com/photo/close-up-photo-of-a-tiled-wall-7911707/" target="_blank" rel="noopener noreferrer">Alesia Kozik / Pexels</a></p>
      </div>
    </section>
  );
}
