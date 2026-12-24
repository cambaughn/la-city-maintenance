import assert from "node:assert/strict";

const day = 86400000;
export const shift = (date, days) =>
  new Date(Date.parse(date) + days * day).toISOString().slice(0, 10);

export function discover(results, year) {
  const hits = results.filter(({ metadata, resource }) => {
    const name = resource.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    return (
      metadata.domain === "data.lacity.org" &&
      ["filter", "dataset"].includes(resource.type) &&
      [
        "myla311cases",
        "myla311servicerequests",
        "myla311servicerequestdata",
      ].some((base) => name === base + year || name === year + base)
    );
  });
  assert(
    hits.length === 1 && /^[a-z0-9]{4}-[a-z0-9]{4}$/.test(hits[0].resource.id),
    "Check the City catalog for the " + year + " MyLA311 dataset",
  );
  return hits[0].resource.id;
}

export function recentWindow(latest, sources, categories, query) {
  // Treat the newest source day as partial, even if it looks complete.
  const dates = Array.from({ length: 14 }, (_, i) => shift(latest, i - 14));
  const rows = [];
  for (const year of new Set(dates.map((d) => d.slice(0, 4)))) {
    const days = dates.filter((d) => d.startsWith(year));
    assert(sources[year], "No dataset for " + year);
    const batch = query(sources[year], {
      select: "date_trunc_ymd(createddate) as day,type,count(*) as total",
      group: "date_trunc_ymd(createddate),type",
      limit: 5000,
      where: `createddate >= '${days[0]}' and createddate < '${shift(days.at(-1), 1)}'`,
    });
    assert(
      batch.length > 0 && batch.length < 5000,
      "Missing or truncated daily data",
    );
    rows.push(...batch);
  }
  const totals = dates.map((date) => {
    const daily = rows.filter(
      (r) =>
        r.day.slice(0, 10) === date &&
        Object.values(categories).some((types) => types.includes(r.type)),
    );
    assert(
      new Set(daily.map((r) => r.type)).size === daily.length,
      "Duplicate category on " + date,
    );
    const n = daily.reduce((sum, r) => sum + Number(r.total), 0);
    assert(
      Number.isSafeInteger(n) && n > 0,
      "Missing daily counts for " + date,
    );
    return n;
  });
  for (const [name, types] of Object.entries(categories)) {
    assert(
      rows.some(
        (r) => types.includes(r.type) && r.day.slice(0, 10) >= dates[7],
      ),
      "Missing service: " + name,
    );
  }
  const sum = (a, b) => totals.slice(a, b).reduce((x, y) => x + y, 0);
  return {
    start: dates[7],
    through: dates[13],
    requests: sum(7, 14),
    previous: sum(0, 7),
  };
}
