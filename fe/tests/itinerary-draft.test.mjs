import assert from "node:assert/strict";
import test from "node:test";
import { generatePlan, tripDates } from "../src/lib/itinerary-draft.ts";

const settings = { city: "Jakarta", country: "Indonesia", startDate: "2028-02-28", endDate: "2028-03-01", travelType: "Solo", travelers: 1, interests: ["history"], activity: "Exploration" };
const place = (name, category = "Destination", city = "Jakarta") => ({ id: name, name, category, city, country: "Indonesia", source: "directory" });

test("fills each local calendar day including leap day, without inventing places", () => {
  const plan = generatePlan(settings, []);
  assert.deepEqual([...new Set(plan.items.map((i) => i.scheduled_date))], ["2028-02-28", "2028-02-29", "2028-03-01"]);
  assert.ok(plan.items.every((i) => i.place_type === "custom_activity" && !i.external_place_id && i.start_time < i.end_time));
  assert.ok(plan.items.some((i) => i.title.includes("sejarah")));
  assert.ok(plan.items.some((i) => i.title.includes("sendiri")));
  const family = generatePlan({ ...settings, travelType: "Family", activity: "Relaxing" }, []);
  assert.ok(family.items.length < plan.items.length);
  assert.notEqual(family.items[0].start_time, plan.items[0].start_time);
  assert.deepEqual(tripDates("2028-01-01", "2028-01-31"), []);
});

test("uses catalog identities, interests and the selected place; excludes other cities", () => {
  const preferred = place("Taman pilihan");
  const places = [place("Taman"), place("Museum Nasional"), place("Museum luar kota", "Destination", "Bandung"), place("Warung", "Restaurant")];
  const plan = generatePlan(settings, places, preferred);
  const ids = plan.items.map((i) => i.external_place_id).filter(Boolean);
  assert.equal(ids[0], preferred.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.includes("Museum luar kota"));
  const withHotel = generatePlan(settings, [...places, place("Hotel pilihan", "Hotel")]);
  assert.ok(withHotel.items.some(i => i.place_type === "hotel" && i.external_place_id === "Hotel pilihan"));
  assert.equal(withHotel.items.filter(i => i.transport_mode).length, tripDates(settings.startDate, settings.endDate).length);
  assert.equal(generatePlan(settings, places).items[0].title, "Museum Nasional");
});

