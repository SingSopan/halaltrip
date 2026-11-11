import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="HalalTrip, ke beranda" scroll>
      <span>
        halal<span className="brand-trip">trip</span>
      </span>
    </Link>
  );
}
