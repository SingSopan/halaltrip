import assert from "node:assert/strict";
import test from "node:test";
import { citySuggestions, filterCities, tripCity, cityCover } from "../src/lib/trip-presentation.ts";

test("city suggestions match prefixes, ignore casing and whitespace, and include J cities", () => {
  const results = filterCities(citySuggestions, " J ");
  assert.ok(results.some((c) => c.label === "Jakarta"));
  assert.ok(results.some((c) => c.label === "Jambi"));
  assert.ok(results.some((c) => c.label === "Jayapura"));
  assert.ok(results.every((c) => c.label.toLowerCase().startsWith("j")));
  assert.deepEqual(filterCities(citySuggestions, "akarta"), []);
  assert.deepEqual(filterCities(citySuggestions, "Atlantis"), []);
});

test("recommendations deduplicate without collapsing same-name cities in different countries", () => {
  const cities = [{ label: "Jakarta", country: "Indonesia" }, ...citySuggestions];
  assert.equal(filterCities(cities, "jak").length, 1);
  assert.equal(filterCities([{ label: "Test", country: "A" }, { label: "Test", country: "B" }], "test").length, 2);
  assert.ok(filterCities(citySuggestions, "").length <= 8);
});

test("saved trips only use covers for their explicitly recorded destination", () => {
  assert.equal(tripCity("Tujuan: Jakarta, Indonesia · Sendiri (1 orang)"), "Jakarta");
  assert.equal(tripCity("Catatan tentang Jakarta"), "");
  assert.equal(cityCover("Jakarta"), "/travel/jakarta.jpg");
  assert.equal(cityCover("Unknown city"), undefined);
});
