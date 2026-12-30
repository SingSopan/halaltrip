import type { Metadata } from "next";
import "./globals.css";
import "./integration.css";
import "./modern.css";
import "./redesign.css";
import "./experience.css";
import "./travel-refresh.css";
import "./trip-folio.css";
import "./home-discovery.css";
import "./itinerary-cards.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Ruangtrip | Rencanakan Perjalanan Ramah Muslim",
  description: "Temukan destinasi, restoran, hotel, dan tempat salat untuk rencana perjalanan Anda.",
  openGraph: { title: "Ruangtrip | Rencanakan Perjalanan Ramah Muslim", siteName: "Ruangtrip", description: "Jelajahi tempat dan susun perjalanan ramah Muslim." },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col"><Providers>{children}</Providers></body>
    </html>
  );
}
