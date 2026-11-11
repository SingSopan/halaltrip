"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Heart, MapPin, Star } from "lucide-react";
import type { Place } from "@/src/types/place";
import { useSavedPlace } from "@/src/hooks/use-saved-place";
import { Score } from "./Score";
import { HalalBadge } from "@/components/restaurant/HalalBadge";

const categoryRoutes = { Destination: "destinations", Restaurant: "restaurants", Hotel: "hotels", Mosque: "mosques" } as const;
const categoryLabels = { Destination: "Destinasi", Restaurant: "Restoran", Hotel: "Hotel", Mosque: "Masjid" } as const;
const halalStatusLabels = { certified: "Bersertifikat halal", muslim_owned: "Milik Muslim", halal_friendly: "Ramah halal", no_pork: "Tanpa babi", unknown: "Belum diketahui" } as const;

export function PlaceCard({ place }: { place: Place }) {
  const router = useRouter();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const { token, canSave, isSaved, mutation: saveMutation } = useSavedPlace(place);
  const href = place.id ? `/${categoryRoutes[place.category]}/${encodeURIComponent(place.id)}` : undefined;
  const safeImage = place.image && (/^https?:\/\//i.test(place.image) || place.image.startsWith("/")) ? place.image : undefined;
  const showImage = safeImage && failedImage !== safeImage;
  const isCertified = place.category === "Restaurant" && place.halal_status === "certified";
  const hotelFeature = place.muslim_friendly_features?.find((feature) => feature.verified);

  return (
    <article className="place-card">
      <div className="card-image">
        <div className="place-image-empty" aria-hidden="true"><MapPin size={25} /><span>{categoryLabels[place.category]}</span></div>
        {showImage && <img className={loadedImage === safeImage ? "is-loaded" : ""} src={safeImage} alt={`${place.name}${place.country ? `, ${place.country}` : ""}`} loading="lazy" decoding="async" onLoad={() => setLoadedImage(safeImage)} onError={() => setFailedImage(safeImage)} />}
        {href && <Link className="card-image-link" href={href} aria-label={`Lihat ${place.name}`} />}
        {canSave && <button type="button" className={`heart-button ${isSaved ? "active" : ""}`} aria-label={`${isSaved ? "Hapus" : "Simpan"} ${place.name}`} onClick={() => {
          if (!token) { router.push("/profile"); return; }
          saveMutation.mutate();
        }} disabled={saveMutation.isPending}>
          <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
        </button>}
      </div>
      <div className="card-body">
        {(place.city || place.country) && <div className="card-location"><MapPin size={13} /> {[place.city, place.country].filter(Boolean).join(", ")}</div>}
        <div className="card-title-row">
          {href ? <Link href={href} className="card-title">{place.name}</Link> : <strong className="card-title">{place.name}</strong>}
          {place.score !== undefined ? <Score value={place.score} /> : place.rating !== undefined ? <span className="rating"><Star size={14} fill="currentColor" /> {place.rating}</span> : null}
        </div>
        {place.description && <p className="card-description">{place.description}</p>}
        <div className="card-foot">
          {isCertified ? <HalalBadge /> : place.category === "Restaurant" && place.halal_status && place.halal_status !== "unknown" ? <span className="verified">{halalStatusLabels[place.halal_status]}</span> : null}
          {place.category === "Mosque" && place.facilities?.length ? <span className="verified">{place.facilities.join(", ")}</span> : null}
          {hotelFeature && <span className="verified">{hotelFeature.name}</span>}
          {href && <Link href={href} className="arrow-link" aria-label={`Lihat ${place.name}`}><ArrowRight size={17} /></Link>}
        </div>
        {!token && canSave && <small className="place-save-hint">Masuk untuk menyimpan tempat ini.</small>}
      </div>
    </article>
  );
}
