"use client";
import { createContext, useContext, useRef, useState, useEffect } from "react";
import { X } from "lucide-react";
import type snapshot from "./data.json";
type Snapshot = typeof snapshot;
const Source = createContext<Snapshot | null>(null);
export default function Dashboard({ data }: { data: Snapshot }) {
  return (
    <Source.Provider value={data}>
      <Home />
    </Source.Provider>
  );
}
function useMetrics() {
  const data = useContext(Source)!;

  const { months, charts } = data;
  const last = months.length - 1;
  function date(i: number) {
    return new Date(months[i] + "-01").toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return { data, months, charts, last, date };
}
function format(n: number, rate: boolean) {
  return rate ? n.toFixed(1) + "%" : n.toLocaleString("en-US");
}
function Chart({
  index,
  rate,
  range,
  open,
  large = false,
}: {
  index: number;
  rate: boolean;
  range: number;
  open?: () => void;
  large?: boolean;
}) {
  const { charts, last, date } = useMetrics();
  const { title, values } = charts[index];
  const [hover, setHover] = useState<number | null>(null);
  const nums = values.map(([total, quick]) =>
    rate ? (100 * quick) / total : total,
  );
  const delta = rate
    ? nums[last] - nums[last - 12]
    : 100 * (nums[last] / nums[last - 12] - 1);
  const shown = nums.slice(-range),
    start = nums.length - shown.length;
  const high = Math.max(...shown),
    low = Math.min(...shown);
  const raw = Math.max((high - low) / 2, rate ? 1 : high * 0.03);
  const base = 10 ** Math.floor(Math.log10(raw));
  const step =
    ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * base >= raw) ?? 10) *
    base;
  const bottom = Math.max(
    0,
    Math.floor(low / step) * step - (low === high ? step : 0),
  );
  const top = Math.min(
    rate ? 100 : Infinity,
    Math.ceil(high / step) * step + (low === high ? step : 0),
  );
  const y = (v: number) => 100 - ((v - bottom) / (top - bottom)) * 100;
  const x = (i: number) => (i * 100) / (shown.length - 1);
  const line = shown.map((v, i) => [x(i) * 3, y(v)].join(",")).join(" ");
  const id = "fill" + index + (large ? "big" : "");
  const active =
    hover === null ? shown.length - 1 : Math.min(hover, shown.length - 1);
  const label = (v: number) =>
    rate ? v + "%" : v >= 1000 ? +(v / 1000).toFixed(2) + "k" : v;
  return (
    <article className={large ? "large" : ""} onClick={open}>
      <h2>{open ? <button className="expand">{title}</button> : title}</h2>
      <div className="value">
        <span>{format(nums[last], rate)}</span>
        <span>
          {delta < 0 ? "−" : "+"}
          {Math.abs(delta).toFixed(1)}
          {rate ? " pp" : "%"} YoY
        </span>
      </div>
      <div
        className="plot"
        tabIndex={0}
        role="slider"
        aria-label={title + " monthly trend"}
        aria-valuemin={start}
        aria-valuemax={last}
        aria-valuenow={active + start}
        aria-valuetext={
          date(active + start) + " " + format(shown[active], rate)
        }
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            setHover(
              Math.max(
                0,
                Math.min(
                  shown.length - 1,
                  active + (e.key === "ArrowLeft" ? -1 : 1),
                ),
              ),
            );
          }
          if (e.key === "Escape") setHover(null);
        }}
        onBlur={() => setHover(null)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setHover(null);
        }}
        onPointerMove={track}
        onPointerDown={track}
      >
        {[top, (top + bottom) / 2, bottom].map((v, i) => (
          <div key={i} className="gridline" style={{ top: i * 50 + "%" }}>
            <span>{label(v)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r=".72" fill="#83949a" />
            </pattern>
          </defs>
          <polygon
            points={"0,100 " + line + " 300,100"}
            fill={"url(#" + id + ")"}
          />
          <polyline
            points={line}
            stroke="var(--ink)"
            strokeWidth={large ? 2 : 1.55}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        <i style={{ left: x(active) + "%", top: y(shown[active]) + "%" }} />
        {hover !== null && (
          <div className="marker" style={{ left: x(active) + "%" }}>
            <b style={active >= shown.length / 2 ? { right: 7 } : { left: 7 }}>
              {date(active + start)} · {format(shown[active], rate)}
            </b>
          </div>
        )}
        <div className="dates">
          <span>{date(start)}</span>
          <span
            style={{
              position: "absolute",
              left: x(Math.floor(shown.length / 2)) + "%",
              transform: "translateX(-50%)",
            }}
          >
            {date(start + Math.floor(shown.length / 2))}
          </span>
          <span>{date(last)}</span>
        </div>
      </div>
    </article>
  );
  function track(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(
      Math.round(
        Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) *
          (shown.length - 1),
      ),
    );
  }
}
function Recent() {
  const { data } = useMetrics();
  const { start, through, requests, previous } = data.recent;
  const change = 100 * (requests / previous - 1);
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    const check = () =>
      setDelayed(Date.now() - Date.parse(data.latest) > 4 * 86400000);
    check();
    const timer = setInterval(check, 3600000);
    return () => clearInterval(timer);
  }, [data.latest]);
  const label = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
    });
  return (
    <div className="recent" data-through={through}>
      <h3>
        {delayed ? "Update delayed" : "Latest seven days"} · {label(start)}–
        {label(through)}, {through.slice(0, 4)}
      </h3>
      <p>
        <strong>{format(requests, false)}</strong> requests across all 12
        services, {Math.abs(change).toFixed(1)}%{" "}
        {change < 0 ? "below" : "above"} the previous week’s{" "}
        {format(previous, false)}.
      </p>
      {delayed && (
        <a href="https://github.com/cambaughn/la-city-maintenance/actions/workflows/refresh.yml">
          Check refresh status
        </a>
      )}
    </div>
  );
}
function Summary({
  rate,
  range,
  focus,
}: {
  rate: boolean;
  range: number;
  focus: number;
}) {
  const { months, charts, last, date } = useMetrics();
  const totals = months.map((_, i) =>
    charts.reduce(
      ([n, q], c) => [n + c.values[i][0], q + c.values[i][1]],
      [0, 0],
    ),
  );
  const [cursor, setCursor] = useState<number | null>(null);
  const all = [...charts.map((c) => c.values), totals];
  const series = all.map((values) => {
    const peak = Math.max(...values.map((v) => v[0]));
    return values
      .slice(-range)
      .map(([n, q]) => 100 * (rate ? q / n : n / peak));
  });
  const x = (i: number) => (100 * i) / (range - 1);
  const i = cursor ?? range - 1;
  const [n, q] = totals[last];
  const [old, closed] = totals[last - 12];
  const current = last - range + 1 + i;
  const [count, quick] = totals[current];
  const comparison = charts[focus]?.values[current];
  const get = (name: string) =>
    charts.find((c) => c.title === name)!.values[last];
  const [dump] = get("Illegal dumping"),
    [paint] = get("Graffiti removal"),
    [lights, fixed] = get("Streetlight repairs"),
    [trees, done] = get("Tree emergencies");
  return (
    <div className="summary">
      <aside>
        <Recent />
        <p>
          In {date(last)}, Los Angeles logged {format(n, false)} requests in
          these categories. A year earlier, the same services drew{" "}
          {format(old, false)} requests.
        </p>
        <p>
          Illegal dumping accounted for {format(dump, false)} cases and graffiti
          removal for {format(paint, false)}. Together they made up{" "}
          {Math.round(((dump + paint) * 100) / n)}% of the total.
        </p>
        <p className="note">
          {rate
            ? "Each line shows the share of requests closed within seven days. The navy line pools all twelve categories."
            : "Each line shows monthly requests as a percentage of that series’ highest month since April 2025. The navy line tracks the combined total against its own peak."}
        </p>
      </aside>
      <div
        className="overview plot"
        role="img"
        aria-label={
          rate
            ? "Seven-day closure rates across twelve categories"
            : "Monthly request volumes relative to each series’ peak"
        }
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setCursor(
            Math.min(
              range - 1,
              Math.max(
                0,
                Math.round(((e.clientX - r.left) / r.width) * (range - 1)),
              ),
            ),
          );
        }}
        onPointerLeave={() => setCursor(null)}
      >
        {[100, 75, 50, 25, 0].map((v) => (
          <div className="gridline" key={v} style={{ top: 100 - v + "%" }}>
            <span>{v}%</span>
          </div>
        ))}
        <svg
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {series.map((line, k) =>
            focus >= 0 && k !== focus && k !== charts.length ? null : (
              <polyline
                key={k}
                points={line
                  .map((v, j) => [x(j) * 3, 100 - v].join(","))
                  .join(" ")}
                stroke={
                  k === charts.length
                    ? "var(--ink)"
                    : k === focus
                      ? "var(--rust)"
                      : "#b9c3c1"
                }
                strokeWidth={
                  k === charts.length ? 2.7 : k === focus ? 2.2 : 1.25
                }
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            ),
          )}
        </svg>
        <i
          style={{
            left: x(i) + "%",
            top: 100 - series[charts.length][i] + "%",
          }}
        />
        {cursor !== null && (
          <div className="marker" style={{ left: x(i) + "%" }}>
            <b style={i >= range / 2 ? { right: 7 } : { left: 7 }}>
              {date(current)} ·{" "}
              {format(rate ? (quick * 100) / count : count, rate)}
              {comparison && (
                <>
                  <br />
                  {charts[focus].title} ·{" "}
                  {format(
                    rate
                      ? (100 * comparison[1]) / comparison[0]
                      : comparison[0],
                    rate,
                  )}
                </>
              )}
            </b>
          </div>
        )}
        <div className="dates">
          {Array.from({ length: range }, (_, j) => j)
            .filter(
              (j) =>
                j === 0 ||
                j === range - 1 ||
                (months[months.length - range + j].endsWith("-01") &&
                  j > 1 &&
                  j < range - 2),
            )
            .map((j) => (
              <span
                key={j}
                style={{
                  position: "absolute",
                  left: x(j) + "%",
                  transform: "translateX(-50%)",
                }}
              >
                {date(months.length - range + j)}
              </span>
            ))}
        </div>
      </div>
      <aside>
        <h3>At City Hall</h3>
        <p>
          In {date(last)}, {format(q, false)} requests closed within seven days.
          That’s {format((100 * q) / n, true)} of the month’s intake, compared
          with {format((100 * closed) / old, true)} a year earlier.
        </p>
        <p>
          The pace varies by service. Of {format(trees, false)} tree
          emergencies, {format(done, false)} closed within a week. For
          streetlight repairs, the figure was {fixed} out of{" "}
          {format(lights, false)}.
        </p>
        <p className="note">
          A closed case can mean a referral or a duplicate. The record alone
          can’t tell us whether a crew finished the work.
        </p>
      </aside>
    </div>
  );
}
function Home() {
  const { data, months, charts, last, date } = useMetrics();
  const [focus, setFocus] = useState(-1);
  const [rate, setRate] = useState(false),
    [range, setRange] = useState(months.length),
    [selected, select] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  function open(i: number) {
    select(i);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  return (
    <>
      <header className="wrap">
        <h1>
          <img
            src={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/icon.svg"}
            width="48"
            height="48"
            alt=""
          />
          LA City <em>Maintenance</em>
        </h1>
        <span className="edition">MyLA311 &nbsp; / &nbsp; {date(last)}</span>
        <button className="about" onClick={() => open(-1)}>
          About
        </button>
        <a href="https://github.com/cambaughn/la-city-maintenance">GitHub</a>
      </header>
      <main className="wrap">
        <div className="controls">
          <div className="legend">
            <span>All 12 services</span>
            <label className={focus >= 0 ? "chosen" : ""}>
              <select
                aria-label="Compare a service with the total"
                value={focus}
                onChange={(e) => setFocus(Number(e.target.value))}
              >
                <option value="-1">Individual services</option>
                {charts.map((c, i) => (
                  <option key={c.title} value={i}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="switch">
            {["Requests", "Closed in 7 days"].map((s, i) => (
              <button
                key={s}
                aria-pressed={rate === !!i}
                onClick={() => setRate(!!i)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="switch period">
            {[6, 12, months.length].map((n, i) => (
              <button
                key={n}
                aria-pressed={n === range}
                onClick={() => setRange(n)}
              >
                {["6M", "1Y", "All"][i]}
              </button>
            ))}
          </div>
        </div>
        <Summary focus={focus} key={range} range={range} rate={rate} />
        <div className="heading">
          <h2>{rate ? "Closed within seven days" : "Service requests"}</h2>
          <span>
            {date(last)} · Monthly {rate ? "share" : "volume"} and annual change
          </span>
        </div>
        <section>
          {charts.map((c, i) => (
            <Chart
              key={c.title + range + rate}
              index={i}
              rate={rate}
              range={range}
              open={() => open(i)}
            />
          ))}
        </section>
        <footer>
          <span>
            Source ·{" "}
            <a
              href={
                "https://data.lacity.org/d/" +
                Object.values(data.sources).at(-1)
              }
            >
              City of Los Angeles Open Data
            </a>
          </span>
          <a href="https://github.com/cambaughn/la-city-maintenance">
            GitHub ↗
          </a>
        </footer>
      </main>
      <dialog
        ref={dialog}
        aria-label={selected < 0 ? "About the data" : charts[selected].title}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="content">
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          {selected < 0 ? (
            <>
              <h2>About the data</h2>
              <p>
                This independent dashboard tracks 12 maintenance categories in
                MyLA311. A case is a request. Multiple people can report one
                problem, and some problems go unreported.
              </p>
              <p>
                The weekly total covers seven days ending before the newest day
                in the city feed. It updates daily as records arrive. Recent
                figures can change.
              </p>
              <p>
                Each chart shows the latest full eligible month and its change
                from the same month a year earlier (YoY). The time controls
                change the chart window. Each chart has its own vertical scale.
              </p>
              <p>
                Closure rates count cases with a recorded closure within seven
                days of creation, divided by all cases opened that month. A
                closure can include a referral or duplicate and does not confirm
                a repair. Changes are in percentage points (pp).
              </p>
              <p>
                History begins with the first full month after the March 2025
                system change. This snapshot includes records through{" "}
                {data.latest} and allows seven days after month end for
                closures.
              </p>
              <p>
                City datasets ·{" "}
                {Object.entries(data.sources).map(([year, id]) => (
                  <a
                    key={year}
                    style={{ marginRight: 8 }}
                    href={"https://data.lacity.org/d/" + id}
                  >
                    {year}
                  </a>
                ))}
              </p>
            </>
          ) : (
            <>
              <Chart
                key={selected}
                index={selected}
                range={range}
                rate={rate}
                large
              />
              <p>MyLA311 · {charts[selected].types.join(" + ")}</p>
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Requests</th>
                    <th>Closed in 7 days</th>
                  </tr>
                </thead>
                <tbody>
                  {charts[selected].values
                    .map(([n, q], i) => (
                      <tr key={i}>
                        <td>{date(i)}</td>
                        <td>{format(n, false)}</td>
                        <td>
                          {format(q, false)} ({format((100 * q) / n, true)})
                        </td>
                      </tr>
                    ))
                    .slice(-range)
                    .reverse()}
                </tbody>
              </table>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
