import { test } from "node:test";
import assert from "node:assert/strict";
import { demoStudio, startStudio } from "../lib/demo-studio.mjs";
import { herstelCV } from "../js/model.mjs";

test("the studio profiles are valid CVs that survive the repair", () => {
  for (const cv of [demoStudio(), startStudio()]) {
    const out = herstelCV(cv).inhoud;
    assert.deepEqual([out.persoon.naam, out.items.length, out.vaardigheden.length, out.personalia.length], [cv.inhoud.persoon.naam, cv.inhoud.items.length, cv.inhoud.vaardigheden.length, cv.inhoud.personalia.length]);
  }
});
