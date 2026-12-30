import assert from "node:assert/strict";
import { test } from "node:test";
import { cardText, condition, direction, MESSAGES, windowsText } from "../../src/i18n/messages";
import { durationText, hour12, time12 } from "../../src/i18n/time";
import { ruleReport } from "../../src/services/reportService";
import { buildFacts, describe } from "../../src/services/facts";
import { rawForecast } from "../helpers/fixtures";

test("12-hour clock in English", () => {
  assert.equal(time12("00:05"), "12:05 AM");
  assert.equal(time12("06:41"), "6:41 AM");
  assert.equal(time12("12:00"), "12:00 PM");
  assert.equal(time12("18:12"), "6:12 PM");
  assert.equal(hour12("16:00"), "4 PM");
  assert.equal(durationText(192), "3h 12m");
});

test("12-hour clock in Hausa uses parts of the day", () => {
  assert.equal(time12("06:41", "ha"), "6:41 na safe");
  assert.equal(time12("13:00", "ha"), "1:00 na rana");
  assert.equal(time12("18:12", "ha"), "6:12 na yamma");
  assert.equal(time12("22:00", "ha"), "10:00 na dare");
  assert.equal(durationText(192, "ha"), "awa 3 da minti 12");
});

test("Hausa has every English message, card reason, condition and direction", () => {
  const { en, ha } = MESSAGES;
  for (const k of Object.keys(en.ui)) assert.ok((ha.ui as Record<string, string>)[k], `ui.${k}`);
  for (const [id, def] of Object.entries(en.cards)) {
    for (const reason of Object.keys(def.reasons)) assert.ok(ha.cards[id as keyof typeof ha.cards].reasons[reason], `${id}.${reason}`);
  }
  for (let code = 0; code < 100; code++) {
    const text = describe(code);
    assert.ok(ha.conditions[text], `condition ${text}`);
  }
  for (const d of ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]) assert.ok(ha.compass[d]);
  assert.equal(ha.weekdays.length, 7);
  assert.equal(ha.months.length, 12);
});

test("card text and windows read naturally", () => {
  const u = { temp: "°C", speed: "km/h", precip: "mm" };
  const c = { id: "outdoor" as const, level: "bad" as const, reason: "heat_window", values: { from: "07:00", to: "09:00" } };
  assert.deepEqual(cardText(c, "en", u), { title: "Work or exercise outside", verdict: "No", reason: "Too hot at midday. Best from 7:00 AM to 9:00 AM." });
  assert.equal(cardText(c, "ha", u).verdict, "A'a");
  assert.equal(
    windowsText([{ from: "17:00", to: "18:00", day: "today" }, { from: "07:00", to: "09:00", day: "tomorrow" }], "en"),
    "5:00 PM to 6:00 PM and tomorrow 7:00 AM to 9:00 AM",
  );
  assert.equal(windowsText([{ from: "07:00", to: "09:00", day: "tomorrow" }], "ha"), "gobe 7:00 na safe zuwa 9:00 na safe");
  assert.equal(condition("Overcast", "ha"), "Gajimare ya rufe");
  assert.equal(direction("NE", "ha"), "Arewa maso Gabas");
});

test("rule report in Hausa keeps the exact numbers", () => {
  const f = buildFacts({ name: "Katsina", region: "", country: "", lat: 1, lon: 1 }, rawForecast(), "metric");
  const r = ruleReport(f, "ha");
  for (const s of ["A yanzu a Katsina", "31.4°C", "29.8°C", "18%", "Arewa maso Gabas", "6:12 na yamma", "3:00 na rana"]) assert.ok(r.includes(s), `missing ${s}`);
});

import { SUBSCRIBE_TEXT } from "../../src/i18n/subscribe";

test("sign-up form text exists in both languages", () => {
  assert.deepEqual(Object.keys(SUBSCRIBE_TEXT.ha).sort(), Object.keys(SUBSCRIBE_TEXT.en).sort());
  assert.match(SUBSCRIBE_TEXT.ha.intro("Katsina"), /Katsina/);
});

test("French has every English message, card reason, condition and direction", () => {
  const { en, fr } = MESSAGES;
  for (const k of Object.keys(en.ui)) assert.ok((fr.ui as Record<string, string>)[k], `ui.${k}`);
  for (const [id, def] of Object.entries(en.cards)) {
    for (const reason of Object.keys(def.reasons)) assert.ok(fr.cards[id as keyof typeof fr.cards].reasons[reason], `${id}.${reason}`);
  }
  for (let code = 0; code < 100; code++) assert.ok(fr.conditions[describe(code)], `condition ${describe(code)}`);
  for (const d of ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]) assert.ok(fr.compass[d]);
  assert.equal(fr.weekdays.length, 7);
  assert.equal(fr.months.length, 12);
  assert.equal(time12("06:05", "fr"), "6:05 du matin");
  assert.equal(time12("18:12", "fr"), "6:12 du soir");
});
