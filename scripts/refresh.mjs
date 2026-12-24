import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const categories = {
  "Illegal dumping": [
    "Illegal Dumping Item Pickup",
    "Illegal Dumping Food Waste",
  ],
  "Graffiti removal": ["Graffiti Removal"],
  "Pavement issues": ["Street Pavement Issues"],
  "Streetlight repairs": ["Streetlight Repair Services"],
  "Tree emergencies": ["Tree Emergency"],
  "Landscape maintenance": ["Landscape Maintenance"],
  "Sidewalk problems": ["Report a Sidewalk Problem"],
  "Street sweeping": ["Street Sweeping"],
  Flooding: ["Flooding"],
  "Traffic signs": ["Traffic Sign Issues"],
  "Traffic signals": ["Traffic Signal Issues"],
  "Public trash cans": ["Public Street Receptacles"],
};
const previous = JSON.parse(readFileSync("app/data.json", "utf8"));
const sources = { ...previous.sources };
const now = new Date();
for (
  let year = Number(Object.keys(sources).at(-1)) + 1;
  year <= now.getUTCFullYear();
  year++
) {
  const catalog = JSON.parse(
    execFileSync(
      "curl",
      [
        "-fsS",
        "--retry",
        "3",
        "--max-time",
        "60",
        "https://api.us.socrata.com/api/catalog/v1?search_context=data.lacity.org&q=MyLA311%20Cases%20" +
          year,
      ],
      { encoding: "utf8" },
    ),
  );
  const hits = catalog.results.filter(
    (r) =>
      r.metadata.domain === "data.lacity.org" &&
      ["filter", "dataset"].includes(r.resource.type) &&
      r.resource.name.trim() === "MyLA311 Cases " + year,
  );
  assert(
    hits.length === 1 && /^[a-z0-9]{4}-[a-z0-9]{4}$/.test(hits[0].resource.id),
    "Check the City catalog for the " + year + " MyLA311 dataset",
  );
  sources[year] = hits[0].resource.id;
}
function query(id, params) {
  return JSON.parse(
    execFileSync(
      "curl",
      [
        "-fsSG",
        "--retry",
        "3",
        "--max-time",
        "240",
        "https://data.lacity.org/resource/" + id + ".json",
        ...Object.entries(params).flatMap(([key, value]) => [
          "--data-urlencode",
          "$" + key + "=" + value,
        ]),
      ],
      { encoding: "utf8" },
    ),
  );
}
const latest = query(Object.values(sources).at(-1), {
  select: "max(createddate) as latest",
})[0].latest;
assert(
  latest.slice(0, 10) >= previous.latest &&
    Date.parse(latest.slice(0, 10)) <= now.getTime() + 86400000,
  "Unexpected source date",
);
const cutoff = new Date(latest.slice(0, 10));
cutoff.setUTCDate(cutoff.getUTCDate() - 7);
const end = cutoff.toISOString().slice(0, 7);
assert(end > previous.months.at(-1), "Refusing a shorter history");
const since = process.argv.includes("--full")
  ? "2025-04"
  : previous.months.at(-2);
const rows = [];
for (const [year, id] of Object.entries(sources)) {
  const start = since > year + "-01" ? since : year + "-01";
  const stop = end <= year + "-12" ? end : Number(year) + 1 + "-01";
  if (start >= stop) continue;
  console.log("Reading", id, start, "to", stop, "exclusive");
  for (let day = new Date(start + "-01"); day < new Date(stop + "-01");) {
    const from = day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 7);
    const to =
      day < new Date(stop + "-01")
        ? day.toISOString().slice(0, 10)
        : stop + "-01";
    const batch = query(id, {
      select:
        "date_trunc_ym(createddate) as month,type,count(*) as total,sum(case(closeddate >= createddate and closeddate <= createddate + 'P7D'::interval,1,true,0)) as quick,max(createddate) as latest",
      group: "date_trunc_ym(createddate),type",
      limit: 5000,
      where: `createddate >= '${from}' and createddate < '${to}'`,
    });
    assert(batch.length > 0 && batch.length < 5000);
    assert(
      batch.some(
        (row) =>
          row.latest.slice(0, 10) ===
          new Date(Date.parse(to) - 86400000).toISOString().slice(0, 10),
      ),
      "Incomplete batch ending " + to,
    );
    rows.push(...batch);
  }
}
const months = [];
for (
  let d = new Date("2025-04-01");
  d.toISOString().slice(0, 7) < end;
  d.setUTCMonth(d.getUTCMonth() + 1)
) {
  months.push(d.toISOString().slice(0, 7));
}
assert(months.length > 12);
const charts = Object.entries(categories).map(([title, types]) => {
  const values = months.map((month, i) => {
    if (month < since)
      return previous.charts.find((c) => c.title === title).values[i];
    const match = rows.filter(
      (r) => r.month.startsWith(month) && types.includes(r.type),
    );
    assert(match.length, title + " " + month);
    const sum = (field) => match.reduce((s, r) => s + Number(r[field]), 0);
    const total = sum("total"),
      quick = sum("quick");
    assert(total > 0 && quick >= 0 && quick <= total);
    return [total, quick];
  });
  return { title, types, values };
});
assert(charts.length === previous.charts.length);
assert(
  now.getTime() - Date.parse(end + "-01") < 45 * 86400000,
  "Missing recent complete month",
);
console.log("Validated", months.length, "months through", months.at(-1));
writeFileSync(
  "app/data.json",
  JSON.stringify(
    { latest: latest.slice(0, 10), sources, months, charts },
    null,
    2,
  ) + "\n",
);
