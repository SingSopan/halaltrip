"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/destinations", label: "Jelajahi" },
  { href: "/map", label: "Peta" },
  { href: "/planner", label: "Rencanakan" },
  { href: "/trips", label: "Perjalanan" },
  { href: "/saved", label: "Tersimpan" },
];
const explorePaths = ["/destinations", "/restaurants", "/hotels", "/mosques"];

export function MobileNavigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return <div className="mobile-top-navigation" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
    <button type="button" className="mobile-menu-button" aria-label={open ? "Tutup menu" : "Buka menu"} aria-controls="mobile-top-menu" aria-expanded={open} onClick={() => setOpen((current) => !current)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
    {open && <nav id="mobile-top-menu" className="mobile-top-menu" aria-label="Navigasi utama mobile">
      {links.map(({ href, label }) => <Link key={href} href={href} aria-current={(href === "/destinations" ? explorePaths.some((path) => pathname === path || pathname.startsWith(path + "/")) : pathname === href || pathname.startsWith(href + "/")) ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
    </nav>}
  </div>;
}
