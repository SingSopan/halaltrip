"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const links = [
  { href: "/destinations", label: "Destinasi" },
  { href: "/restaurants", label: "Restoran" },
  { href: "/hotels", label: "Hotel" },
  { href: "/mosques", label: "Masjid & tempat salat" },
];
export function ExploreNav() {
  const pathname = usePathname();
  return <nav className="explore-nav" aria-label="Kategori tempat">{links.map((item) => <Link key={item.href} href={item.href} aria-current={pathname.startsWith(item.href) ? "page" : undefined}>{item.label}</Link>)}</nav>;
}
