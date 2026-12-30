"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { exploreLinks as links } from "@/src/lib/place-categories";
export function ExploreNav() {
  const pathname = usePathname();
  return <nav className="explore-nav" aria-label="Kategori tempat">{links.map((item) => <Link key={item.href} href={item.href} aria-current={pathname.startsWith(item.href) ? "page" : undefined}>{item.label}</Link>)}</nav>;
}
