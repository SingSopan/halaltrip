"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import { Brand } from "./Brand";
import { ProfileAvatar } from "./ProfileAvatar";
import { exploreLinks } from "@/src/lib/place-categories";
import { MobileNavigation } from "./MobileNavigation";
import { useAuthStore } from "@/src/stores/use-auth-store";

const explore = [
  ...exploreLinks,
  { href: "/map", label: "Peta tempat" },
];

const links = [
  { href: "/planner", label: "Rencanakan" },
  { href: "/trips", label: "Perjalanan" },
  { href: "/saved", label: "Tersimpan" },
];

export function Navbar() {
  const pathname = usePathname();
  const exploreMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (exploreMenu.current) exploreMenu.current.open = false; }, [pathname]);
  const user = useAuthStore((state) => state.user);
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  const exploreActive = explore.some(({ href }) => active(href));

  return <header className="site-header">
    <div className="nav-wrap">
      <Brand />
      <nav className="top-navigation" aria-label="Navigasi utama">
        <details className="top-explore" ref={exploreMenu}>
          <summary className={exploreActive ? "top-link active" : "top-link"}>Jelajahi <ChevronDown size={15} aria-hidden="true" /></summary>
          <div className="top-explore-menu">{explore.map(({ href, label }) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>{label}</Link>)}</div>
        </details>
        {links.map(({ href, label }) => <Link key={href} href={href} className="top-link" aria-current={active(href) ? "page" : undefined}>{label}</Link>)}
      </nav>
      <Link href={user ? "/profile" : "/login"} className={user ? "account-link signed-in" : "account-link"} aria-label={user ? "Profil " + user.name : "Masuk"} aria-current={user && active("/profile") ? "page" : undefined}>
        {user ? <ProfileAvatar name={user.name} /> : <UserRound size={17} aria-hidden="true" />}
        <span>{user ? "Profil" : "Masuk"}</span>
      </Link>
      <MobileNavigation />
    </div>
  </header>;
}
