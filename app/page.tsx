"use client";
import { useRef, useState } from "react";
import {
  Truck,
  SprayCan,
  Construction,
  Lightbulb,
  Trees,
  Shrub,
  Footprints,
  BrushCleaning,
  Waves,
  Signpost,
  TrafficCone,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  X,
  Maximize2,
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
} from "lucide-react";
import data from "./data.json";
import Sky from "./sky";

const icons = [
  Truck,
  SprayCan,
  Construction,
  Lightbulb,
  Trees,
  Shrub,
  Footprints,
  BrushCleaning,
  Waves,
  Signpost,
  TrafficCone,
  Trash2,
];
const { months, charts } = data;
const last = months.length - 1;
function date(i: number) {
  return new Date(months[i] + "-01").toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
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
  const { title, values } = charts[index],
    Icon = icons[index];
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
    <article className={large ? "large" : ""}>
      <h2>
        <Icon size={19} />
        {title}
        {open && (
          <button
            className="expand"
            aria-label={"Expand " + title}
            onClick={open}
          >
            <Maximize2 size={15} />
          </button>
        )}
      </h2>
      <div className="value">
        {format(nums[last], rate)}
        <span className={delta < 0 ? "down" : "up"}>
          {delta < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
          {Math.abs(delta).toFixed(1)}
          {rate ? " pp" : "%"}
        </span>
        <small>YoY</small>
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
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="#2978ff" stopOpacity=".21" />
              <stop offset="1" stopColor="#2978ff" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <polygon
            points={"0,100 " + line + " 300,100"}
            fill={"url(#" + id + ")"}
          />
          <polyline
            points={line}
            stroke="#1666ed"
            strokeWidth={large ? 2.8 : 2.15}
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
export default function Home() {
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
      <header>
        <div className="wrap hero">
          <div className="kicker">
            <span /> LOS ANGELES &nbsp; / &nbsp; MYLA311
          </div>
          <h1>LA City Maintenance</h1>
          <p>Citywide trends in 311 requests and case closures.</p>
          <Sky />
        </div>
      </header>
      <main className="wrap">
        <div className="controls">
          <div className="switch">
            {["Requests", "Closed in 7 days"].map((s, i) => (
              <button
                key={s}
                aria-pressed={rate === !!i}
                onClick={() => setRate(!!i)}
              >
                {i ? <Clock3 /> : <ChartNoAxesCombined />}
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
          <button className="about" onClick={() => open(-1)}>
            <Info />
            About the data
          </button>
        </div>
        <div className="context">
          <CalendarDays />
          {date(last)} <em />{" "}
          {rate
            ? "Share closed within 7 days · Change in percentage points"
            : "Monthly requests · Change from a year earlier"}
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
            <a href="https://data.lacity.org/d/2cy6-i7zn">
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
                <a href="https://data.lacity.org/d/73a2-6ar5">2025</a> and{" "}
                <a href="https://data.lacity.org/d/2cy6-i7zn">2026</a>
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
