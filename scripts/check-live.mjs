import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
const { latest, recent, months } = JSON.parse(
  readFileSync("app/data.json", "utf8"),
);
assert(
  Date.now() - Date.parse(latest) < 4 * 86400000,
  "Source has not advanced in over three days",
);
const month = new Date(months.at(-1) + "-01").toLocaleDateString("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
// On a quiet site the first request may trigger background regeneration.
for (let attempt = 0; attempt < 4; attempt++) {
  try {
    const res = await fetch("https://cambaughn.com/la-city-maintenance", {
      signal: AbortSignal.timeout(20000),
    });
    assert(res.ok, "Dashboard HTTP " + res.status);
    const html = await res.text();
    assert(
      html.includes('data-through="' + recent.through + '"'),
      "Production has not reached " + recent.through,
    );
    assert(
      html.includes(recent.requests.toLocaleString("en-US")) &&
        html.includes(month),
      "Unexpected weekly count or chart month",
    );
    console.log("Production matches snapshot", recent.through, month);
    break;
  } catch (error) {
    if (attempt === 3) throw error;
    console.warn(error.message);
    await wait(25000);
  }
}
