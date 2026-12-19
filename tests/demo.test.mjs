import test from "node:test";
import assert from "node:assert/strict";
import { demoCV } from "../js/demo.mjs";
import { herstelCV } from "../js/model.mjs";

test("the example CV is a made-up person and survives the repair step unchanged in shape", () => {
  const cv = demoCV(), fixed = herstelCV(cv);
  assert.equal(fixed.inhoud.persoon.naam, "Jane Doe");
  assert.equal(fixed.inhoud.items.length, cv.inhoud.items.length);
  assert.equal(fixed.inhoud.personalia.length, 12);
  assert.ok(!/@(gmail|hotmail)\.|\d{4} ?[A-Z]{2} [A-Z]/.test(JSON.stringify(cv).replace(/1234 AB|5678 CD/g, "")), "no real-looking address or mailbox");
});
