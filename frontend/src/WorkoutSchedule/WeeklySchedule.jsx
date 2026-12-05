import { useMemo, useState } from "react";
import { addDays } from "../lib/workoutPlan";

const DOW = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const toDate = (d) => new Date(`${d}T00:00:00`);

// Monday of the week that contains `dateStr` (weeks run Mon–Sun, like the schedule strip).
function weekStartOf(dateStr) {
  const offset = (toDate(dateStr).getDay() + 6) % 7; // Mon = 0 … Sun = 6
  return addDays(dateStr, -offset);
}

function rangeLabel(start) {
  const a = toDate(start);
  const b = toDate(addDays(start, 6));
  const month = (d) => d.toLocaleDateString(undefined, { month: "short" });
  return a.getMonth() === b.getMonth()
    ? `${month(a)} ${a.getDate()}–${b.getDate()}`
    : `${month(a)} ${a.getDate()} – ${month(b)} ${b.getDate()}`;
}

// "Week 2 · Push Day" -> "Push Day" so the label fits in a day cell.
const shortLabel = (label) => (label ?? "Workout").replace(/^Week \d+\s·\s/, "");

// Which week to open on: this week if the plan runs today, otherwise the next unfinished
// session, otherwise the plan's first week.
function initialWeek(plan, today) {
  const dates = plan.days.map((d) => d.date).sort();
  if (dates.length === 0) return weekStartOf(today);
  const thisWeek = weekStartOf(today);
  if (dates.some((d) => weekStartOf(d) === thisWeek)) return thisWeek;
  const open = plan.days
    .filter((d) => d.exercises?.some((e) => !e.completed))
    .map((d) => d.date)
    .sort();
  const upcoming = open.find((d) => d >= today) ?? open[open.length - 1];
  return weekStartOf(upcoming ?? dates[0]);
}

/**
 * WeeklySchedule
 * Week strip (Mon–Sun) for the current plan, with the selected day's exercises underneath and
 * the "Start a session" button that hands that day to the camera page.
 *
 * Props: plan (toSchedulePlan shape), today ("YYYY-MM-DD"), onStartSession(plan, day), onNewPlan.
 * Remount with key={plan.id} when the plan changes.
 */
export default function WeeklySchedule({ plan, today, onStartSession, onNewPlan }) {
  const [weekStart, setWeekStart] = useState(() => initialWeek(plan, today));

  const byDate = useMemo(() => {
    const map = new Map();
    for (const day of plan.days) {
      const entry = map.get(day.date) ?? { date: day.date, label: day.label, exercises: [] };
      entry.exercises = [...entry.exercises, ...(day.exercises ?? [])];
      map.set(day.date, entry);
    }
    return map;
  }, [plan]);

  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const [picked, setPicked] = useState(null);
  const selectedDate = (() => {
    if (picked && week.includes(picked)) return picked;
    if (week.includes(today)) return today;
    return week.find((d) => byDate.has(d)) ?? week[0];
  })();
  const selected = byDate.get(selectedDate) ?? null;

  const shiftWeek = (n) => {
    setWeekStart((w) => addDays(w, n * 7));
    setPicked(null);
  };

  const remaining = selected ? selected.exercises.filter((e) => !e.completed) : [];
  const dayDone = selected && selected.exercises.length > 0 && remaining.length === 0;

  const statusOf = (date) => {
    const day = byDate.get(date);
    if (!day || day.exercises.length === 0) return "rest";
    if (day.exercises.every((e) => e.completed)) return "done";
    if (date < today) return "missed";
    return "open";
  };

  const selectedTitle = toDate(selectedDate).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <section className="ws-card ws-sched" aria-label="Weekly schedule">
      <div className="ws-sched-head">
        <div>
          <h2 className="ws-sched-title">Weekly schedule</h2>
          <p className="ws-sched-plan">{plan.name}</p>
        </div>
        <div className="ws-sched-nav">
          <button type="button" aria-label="Previous week" onClick={() => shiftWeek(-1)}>
            ‹
          </button>
          <span>{rangeLabel(weekStart)}</span>
          <button type="button" aria-label="Next week" onClick={() => shiftWeek(1)}>
            ›
          </button>
        </div>
      </div>

      <div className="ws-week" role="group" aria-label="Days of the week">
        {week.map((date, i) => {
          const status = statusOf(date);
          const day = byDate.get(date);
          const classes = [
            "ws-day-cell",
            `is-${status}`,
            date === today ? "is-today" : "",
            date === selectedDate ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={date}
              type="button"
              className={classes}
              aria-pressed={date === selectedDate}
              aria-label={`${DOW[i]} ${toDate(date).getDate()}: ${day ? shortLabel(day.label) : "Rest"}${
                status === "done" ? ", completed" : ""
              }`}
              onClick={() => setPicked(date)}
            >
              <span className="ws-day-cell-dow">{DOW[i]}</span>
              <span className="ws-day-cell-num">{toDate(date).getDate()}</span>
              <span className="ws-day-cell-label">{day ? shortLabel(day.label) : "Rest"}</span>
              <span className="ws-day-dot" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="ws-sched-detail">
        {selected ? (
          <>
            <strong className="ws-sched-detail-title">{shortLabel(selected.label)}</strong>
            <p className="ws-sched-detail-sub">
              {selectedTitle} · {selected.exercises.length} exercise{selected.exercises.length === 1 ? "" : "s"}
              {dayDone ? " · complete" : ""}
            </p>
            <ul className="ws-sched-ex">
              {selected.exercises.slice(0, 5).map((e) => (
                <li key={e.id} className={e.completed ? "is-done" : ""}>
                  <span>{e.name}</span>
                  <span>
                    {e.sets} × {e.reps}
                  </span>
                </li>
              ))}
              {selected.exercises.length > 5 && (
                <li className="ws-sched-more">+{selected.exercises.length - 5} more</li>
              )}
            </ul>
          </>
        ) : (
          <>
            <strong className="ws-sched-detail-title">Rest day</strong>
            <p className="ws-sched-detail-sub">{selectedTitle} · nothing scheduled in this plan</p>
          </>
        )}
      </div>

      <div className="ws-sched-actions">
        <button
          type="button"
          className="ws-open-btn"
          disabled={!selected || remaining.length === 0}
          onClick={() => onStartSession?.(plan, { ...selected, exercises: selected.exercises })}
        >
          {dayDone ? "Day complete" : "Start a session"}
        </button>
        <button type="button" className="ws-open-btn ws-open-btn--ghost" onClick={onNewPlan}>
          New plan
        </button>
      </div>
    </section>
  );
}
