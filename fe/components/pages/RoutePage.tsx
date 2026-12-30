"use client";

import { Footer, Header } from "@/components/layout";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Listing } from "./ListingPage";
import { Detail } from "./DetailPage";
import { PlannerV2 } from "./PlannerV2";
import { TripDetail } from "./TripsPage";
import { TripsListV2 } from "./TripsListV2";
import { Itinerary } from "./ItineraryPage";
import { SavedPage } from "./SavedPage";
import { Profile } from "./ProfilePage";
import { AuthPage } from "./AuthPage";
import { MapPage } from "./MapPage";
import { NotFoundPage as NotFound } from "./NotFoundPage";

export function RoutePage({ segments, plannerInitial, searchQuery }: { segments: string[]; plannerInitial?: { city?: string; startDate?: string; endDate?: string; travelType?: string }; searchQuery?: string }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current === pathname) return;
    const previousTrip = previousPath.current.match(/^\/(?:itinerary|trips)\/([^/]+)$/)?.[1];
    const currentTrip = pathname.match(/^\/(?:itinerary|trips)\/([^/]+)$/)?.[1];
    previousPath.current = pathname;
    if (currentTrip && previousTrip === currentTrip) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const top = segments[0] ?? "";
  const slug = segments[1];

  const renderContent = () => {
    if (["destinations", "restaurants", "hotels", "mosques"].includes(top)) {
      return slug ? <Detail kind={top} slug={slug} /> : <Listing key={top} kind={top} initialSearch={searchQuery} />;
    }
    if (top === "planner" || (top === "trips" && slug === "new")) {
      return <PlannerV2 initial={plannerInitial} />;
    }
    if (top === "trips" && slug) {
      return <TripDetail key={slug} id={slug} />;
    }
    if (top === "trips" || (top === "dashboard" && !slug)) {
      return <TripsListV2 />;
    }
    if (top === "itinerary" && slug) {
      return <Itinerary key={slug} id={slug} />;
    }
    if (top === "saved") {
      return <SavedPage />;
    }
    if (top === "profile") {
      return <Profile />;
    }
    if (top === "map") return <MapPage />;
    if (top === "login") return <AuthPage initialMode="login" />;
    if (top === "register") return <AuthPage initialMode="register" />;
    return <NotFound />;
  };

  const isPlannerShell =
    top === "planner" || (top === "trips" && slug === "new");

  return (
    <>
      <Header />
      <main className={`page-shell ${isPlannerShell ? "planner-shell" : ""}`}>
        {renderContent()}
      </main>
      <Footer />
    </>
  );
}
