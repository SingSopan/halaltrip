"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Heart, PersonStanding, Users, UserRound } from "lucide-react";
import { CitySearch } from "./CitySearch";
import { activityLabels, interestLabels, travelLabels, type Settings } from "@/src/lib/itinerary-draft";
import { recommendCities } from "@/src/services";
import type { Activity, Interest, TravelType } from "@/src/types/api";

const companions = { Solo: UserRound, Couple: Heart, Family: PersonStanding, Friends: Users };
export function TripPreferences({ settings, onChange, token }: { settings: Settings; onChange: (value: Settings) => void; token: string | null }) {
  const { city, country, travelType, startDate, endDate, interests, activity } = settings;
  const cities = useQuery({
    queryKey: ["planner-cities", interests, activity, travelType],
    queryFn: () => recommendCities({ interests, activity, travel_type: travelType, top_n: 5 }, token),
    staleTime: 300000, retry: false,
  });
  function update(patch: Partial<Settings>) { onChange({ ...settings, ...patch }); }
  return <div className="folio-sheet">
    <section className="folio-section"><div className="preference-heading"><h2>Mau pergi ke mana?</h2><p>Pilih kota, lalu tentukan tanggal perjalanan Anda.</p></div>
      <CitySearch value={city} recommendations={cities.data || []} loading={cities.isFetching} onChange={(city) => update({ city })} onSelect={(city) => update({ city: city.label, country: city.country || "" })} />
      <label className="folio-field">Negara <small>Opsional</small><input maxLength={80} value={country} onChange={(e) => update({ country: e.target.value })} placeholder="Misalnya, Indonesia" /></label>
      <div className="folio-pair">
        <label className="folio-field">Berangkat<input required type="date" value={startDate} onChange={(e) => update({ startDate: e.target.value, endDate: endDate < e.target.value ? e.target.value : endDate })} /></label>
        <label className="folio-field">Pulang<input required type="date" min={startDate} value={endDate} onChange={(e) => update({ endDate: e.target.value })} /></label>
      </div>
    </section>
    <section className="folio-section"><div className="preference-heading"><h2>Perjalanan sesuai gaya Anda</h2><p>Sesuaikan teman perjalanan, ritme, dan tempat yang ingin dijelajahi.</p></div>
      <fieldset><legend>Dengan siapa Anda pergi?</legend><div className="folio-companions">
        {(Object.keys(companions) as TravelType[]).map((type) => {
          const Icon = companions[type];
          return <label key={type}><input type="radio" name="companion" value={type} checked={type === travelType} onChange={() => update({ travelType: type, travelers: type === "Solo" ? 1 : type === "Couple" ? 2 : Math.max(2, settings.travelers) })} /><span><Icon size={20} />{travelLabels[type]}</span></label>;
        })}
      </div></fieldset>
      {(travelType === "Family" || travelType === "Friends") && <label className="folio-field">Jumlah peserta<input required type="number" min={2} max={99} value={settings.travelers || ""} onChange={(e) => update({ travelers: Number(e.target.value) })} /></label>}
      <fieldset><legend>Ritme aktivitas</legend><div className="folio-options">{(Object.keys(activityLabels) as Activity[]).map((a) => <button type="button" key={a} aria-pressed={activity === a} onClick={() => update({ activity: a })}>{activityLabels[a]}</button>)}</div></fieldset>
      <fieldset><legend>Minat perjalanan <small>Bisa pilih beberapa</small></legend><div className="folio-options">{(Object.keys(interestLabels) as Interest[]).map((i) => <button type="button" key={i} aria-pressed={interests.includes(i)} onClick={() => update({ interests: interests.includes(i) ? interests.filter((v) => v !== i) : [...interests, i] })}>{interests.includes(i) && <Check size={14} />}{interestLabels[i]}</button>)}</div></fieldset>
    </section>
  </div>;
}

