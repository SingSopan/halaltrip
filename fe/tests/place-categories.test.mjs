import assert from "node:assert/strict";
import test from "node:test";
import { destinationCategory, destinationTypes } from "../src/lib/place-categories.ts";

test("categorizes the provider's mixed-use places by their primary activity", () => {
  const examples = [
    [["leisure", "park", "catering", "restaurant"], "Destination"],
    [["catering", "restaurant", "tourism"], "Restaurant"],
    [["building", "catering", "food_court"], "Restaurant"],
    [["religion", "place_of_worship", "islam", "tourism"], "Mosque"],
    [["accommodation", "hotel", "tourism"], "Hotel"],
    [["entertainment", "museum"], "Destination"],
  ];
  for (const [tags, category] of examples) {
    assert.equal(destinationCategory(tags), category, tags.join(", "));
  }
});

test("accepts single and comma-separated types without guessing from unrelated tags", () => {
  assert.equal(destinationCategory(destinationTypes(" Food Court ")), "Restaurant");
  assert.equal(destinationCategory(destinationTypes("building, PLACE_OF_WORSHIP")), "Mosque");
  assert.equal(destinationCategory(destinationTypes([null, "HOTEL", 1])), "Hotel");
  assert.equal(destinationCategory(destinationTypes("halal")), "Destination");
  assert.equal(destinationCategory(destinationTypes(undefined)), "Destination");
});
