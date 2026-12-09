"use client";

import { useId, useState } from "react";
import { MapPin, Search, ArrowUpRight } from "lucide-react";
import { citySuggestions, filterCities, type CityChoice } from "@/src/lib/trip-presentation";

export function CitySearch({ value, recommendations, loading, onChange, onSelect }: {
  value: string; recommendations: CityChoice[]; loading: boolean;
  onChange: (value: string) => void; onSelect: (city: CityChoice) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = filterCities([...recommendations, ...citySuggestions], value);
  const suggested = recommendations.length ? recommendations.slice(0, 4) : citySuggestions.filter((c) => ["Jakarta", "Yogyakarta", "Bandung", "Malang"].includes(c.label));
  function select(city: CityChoice) { onSelect(city); setOpen(false); setActive(-1); }
  return <div className="city-search" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label className="folio-field" htmlFor={id}>Kota tujuan</label>
    <div className="city-search-input"><Search size={20} aria-hidden="true" /><input id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id + "-list"} aria-activedescendant={open && active >= 0 && options[active] ? id + "-" + active : undefined} aria-describedby={id + "-hint"} autoComplete="off" required maxLength={100} placeholder="Mau menjelajah kota mana?" value={value} onFocus={() => setOpen(true)} onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }} onKeyDown={(e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((a) => options.length ? a < 0 ? e.key === "ArrowDown" ? 0 : options.length - 1 : (a + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length : -1); }
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
      if (e.key === "Enter" && open && active >= 0 && options[active]) { e.preventDefault(); select(options[active]); }
    }} /></div>
    {open && <div className="city-dropdown"><span className="city-dropdown-label">{value.trim() ? "Kota yang cocok" : "Jelajahi kota"}</span><ul id={id + "-list"} role="listbox" aria-label="Saran kota">{options.map((city, i) => <li key={city.label + city.country} id={id + "-" + i} role="option" aria-selected={active === i} onMouseDown={(e) => e.preventDefault()} onClick={() => select(city)}><MapPin size={18} /><span><strong>{city.label}</strong><small>{city.country || "Pilih kota ini"}</small></span><ArrowUpRight size={16} /></li>)}</ul>{!options.length && <p>Tidak ada saran yang cocok. Anda tetap bisa menggunakan kota yang diketik.</p>}</div>}
    <p className="folio-hint" id={id + "-hint"}>Ketik nama kota, atau pilih inspirasi di bawah.</p>
    <div className="city-recommendations"><span>{loading ? "Memuat rekomendasi…" : recommendations.length ? "Untuk perjalanan Anda" : "Inspirasi kota"}</span><div className="folio-options">{suggested.map((city) => <button key={city.label + city.country} type="button" aria-pressed={value === city.label} onClick={() => select(city)}><MapPin size={14} />{city.label}</button>)}</div></div>
  </div>;
}
