import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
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
const sources = { 2025: "73a2-6ar5", 2026: "2cy6-i7zn" };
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
const cutoff = new Date(latest.slice(0, 10));
cutoff.setUTCDate(cutoff.getUTCDate() - 7);
const end = cutoff.toISOString().slice(0, 7);
const rows = [];
for (const [year, id] of Object.entries(sources)) {
  const start = year === "2025" ? "2025-04" : year + "-01";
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
  const values = months.map((month) => {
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
writeFileSync(
  "app/data.json",
  JSON.stringify(
    { latest: latest.slice(0, 10), sources, months, charts },
    null,
    2,
  ) + "\n",
);
