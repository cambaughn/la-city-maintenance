import Dashboard from "./dashboard";
import baseline from "./data.json";

export const revalidate = 3600;

async function loadSnapshot() {
  const response = await fetch(
    "https://raw.githubusercontent.com/cambaughn/la-city-maintenance/main/app/data.json?weekly=1",
    { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) throw new Error("Snapshot HTTP " + response.status);
  const data: typeof baseline = await response.json();
  if (
    data.latest < baseline.latest ||
    !Number.isSafeInteger(data.recent.requests) ||
    data.recent.requests <= 0 ||
    !Number.isSafeInteger(data.recent.previous) ||
    data.recent.previous <= 0 ||
    Date.parse(data.latest) - Date.parse(data.recent.through) !== 86400000 ||
    Date.parse(data.latest) - Date.parse(data.recent.start) !== 7 * 86400000 ||
    !/^\d{4}-\d\d-\d\d$/.test(data.latest) ||
    data.months.length < baseline.months.length ||
    data.months.some(
      (month, i) =>
        month !== new Date(Date.UTC(2025, 3 + i, 1)).toISOString().slice(0, 7),
    ) ||
    data.charts.length !== baseline.charts.length ||
    data.charts.some(
      (chart, i) =>
        chart.title !== baseline.charts[i].title ||
        chart.values.length !== data.months.length ||
        chart.values.some(
          ([n, q]) =>
            !Number.isSafeInteger(n) ||
            !Number.isSafeInteger(q) ||
            n <= 0 ||
            q < 0 ||
            q > n,
        ),
    )
  )
    throw new Error("Invalid MyLA311 snapshot");
  return data;
}
export default async function Page() {
  // Throw on regeneration failure so Next keeps the last successful page.
  const data = await loadSnapshot();
  return <Dashboard data={data} />;
}
