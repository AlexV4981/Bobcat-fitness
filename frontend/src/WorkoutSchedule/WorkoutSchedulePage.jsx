import React, { useEffect, useMemo, useState } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import WorkoutOptionsMenu from "../components/WorkoutCrud/WorkoutOptionsMenu";
import ConfirmDialog from "../components/WorkoutCrud/ConfirmDialog";
import StarterKitDialog from "./StarterKitDialog";
import PlanEditor from "./PlanEditor";
import PillToggle from "./PillToggle";
import WeeklySchedule from "./WeeklySchedule";
import ManualWorkoutBuilder from "./ManualWorkoutBuilder";
import AIWorkoutPage from "../AIWorkout/AIWorkoutPage";
import { createStarterWorkouts, deleteWorkout, listWorkouts, setExerciseCompleted, updatePlanDays } from "../services/workoutService";
import { instantiateStarter, STARTER_PLANS } from "../lib/starterPlans";
import { cleanPlanDraft, daysOf, draftFromPlan, localToday, toSchedulePlan, validatePlanDraft } from "../lib/workoutPlan";
import { useDeviceMode } from "../hooks/useDeviceMode";
import "./WorkoutSchedulePage.css";

const CHART_COLORS = {
  green: "#768e5b",
  orange: "#B8641A",
  greyLine: "#C9C9C2",
  tickText: "#8A8A83",
  axisLine: "#E4E4DE",
  grid: "#F0F0EC",
};

const CURRENT_PLAN_KEY = "bobcat.currentPlanId";
const readCurrentId = () => {
  try { return localStorage.getItem(CURRENT_PLAN_KEY); } catch { return null; }
};
const writeCurrentId = (id) => {
  try { localStorage.setItem(CURRENT_PLAN_KEY, id); } catch { /* storage might be disabled */ }
};

const VIEW_OPTIONS = [
  { value: "mine", label: "My workouts" },
  { value: "create", label: "Create workout" },
];
const CREATE_OPTIONS = [
  { value: "manual", label: "Manual" },
  { value: "ai", label: "AI generator" },
];

function toDate(d) {
  return new Date(`${d}T00:00:00`);
}

function formatShort(d) {
  if (!d) return "";
  return toDate(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function isSameDay(a, b) {
  return a === b;
}

function isPast(dateStr, today) {
  return toDate(dateStr) < toDate(today);
}

function sortDays(days = []) {
  return [...days].sort((a, b) => toDate(a.date) - toDate(b.date));
}

function buildBurnupSeries(plan) {
  if (!plan || !plan.days) return [];
  let cumulativeTarget = 0;
  let cumulativeCompleted = 0;

  return sortDays(plan.days).map((day) => {
    cumulativeTarget += day.exercises.length;
    cumulativeCompleted += day.exercises.filter((e) => e.completed).length;
    return {
      date: day.date,
      dateLabel: formatShort(day.date),
      target: cumulativeTarget,
      completed: cumulativeCompleted,
    };
  });
}

function planStats(plan) {
  if (!plan || !plan.days) return { total: 0, done: 0, pct: 0 };
  const allExercises = plan.days.flatMap((d) => d.exercises);
  const total = allExercises.length;
  const done = allExercises.filter((e) => e.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, pct };
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const completed = payload.find((p) => p.dataKey === "completed")?.value ?? 0;
  const target = payload.find((p) => p.dataKey === "target")?.value ?? 0;
  return (
    <div className="ws-tooltip">
      <div className="ws-tooltip-title">{label}</div>
      <div>Completed: {completed}</div>
      <div className="ws-tooltip-secondary">Scheduled: {target}</div>
    </div>
  );
}

function Legend({ swatch, label, dashed }) {
  return (
    <div className="ws-legend-item">
      <span
        className={`ws-legend-swatch ${dashed ? "ws-legend-swatch--dashed" : ""}`}
        style={{ "--swatch": swatch }}
      />
      <span className="ws-legend-label">{label}</span>
    </div>
  );
}

const STATUS_TEXT = {
  done: "Done",
  today: "Today",
  missed: "Missed",
  upcoming: "Upcoming",
};

function statusOf(day, exercise, today) {
  if (exercise.completed) return "done";
  if (isSameDay(day.date, today)) return "today";
  if (isPast(day.date, today)) return "missed";
  return "upcoming";
}

function ExerciseRow({ day, exercise, today, onToggle }) {
  const status = statusOf(day, exercise, today);

  return (
    <li className="ws-exercise-row">
      <button
        type="button"
        className={`ws-check ${exercise.completed ? "is-checked" : ""}`}
        onClick={() => onToggle(day.date, exercise.id)}
        aria-pressed={exercise.completed}
      >
        {exercise.completed && (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3 8.5L6.2 11.5L13 4.5"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      <div className="ws-exercise-info">
        <div className={`ws-exercise-name ${exercise.completed ? "is-done" : ""}`}>
          {exercise.name}
        </div>
        <div className="ws-exercise-detail">
          {exercise.sets} sets × {exercise.reps}
        </div>
      </div>

      <span className={`ws-status ws-status--${status}`}>{STATUS_TEXT[status]}</span>
    </li>
  );
}

function ExercisePanel({ days, today, onToggle }) {
  return (
    <section className="ws-card ws-exercises">
      <h2 className="ws-exercises-title">Exercises</h2>
      {days.length === 0 && (
        <p className="ws-exercises-empty">No exercises scheduled yet.</p>
      )}
      {days.map((day) => (
        <div key={day.date} className="ws-day">
          <div className="ws-day-header">
            <span className="ws-day-label">{day.label}</span>
            <span className="ws-day-date">{formatShort(day.date)}</span>
          </div>
          <ul className="ws-exercise-list">
            {day.exercises.map((exercise) => (
              <ExerciseRow
                key={exercise.id}
                day={day}
                exercise={exercise}
                today={today}
                onToggle={onToggle}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default function WorkoutSchedulePage({
  today = localToday(),
  onToggleExercise,
  onStartSession,
  initialView = "mine", // "mine" | "create"
  initialCreateMode = "manual", // "manual" | "ai"
  isGuest = false,
}) {
  const { isMobile } = useDeviceMode();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editDraft, setEditDraft] = useState(null);
  const [editOriginal, setEditOriginal] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [starterOpen, setStarterOpen] = useState(false);
  const [addingStarter, setAddingStarter] = useState(false);
  const [starterError, setStarterError] = useState("");

  // Hub state: which top pill is on, and which create mode. The create screens stay mounted once
  // opened (just hidden) so a half-built workout isn't lost when you flip back to My workouts.
  const [view, setView] = useState(initialView);
  const [createMode, setCreateMode] = useState(initialCreateMode);
  const [seen, setSeen] = useState(() => ({
    manual: initialView === "create" && initialCreateMode === "manual",
    ai: initialView === "create" && initialCreateMode === "ai",
  }));
  const [aiIntent, setAiIntent] = useState(null); // { id, mode } to open a saved workout in the generator
  const [currentId, setCurrentId] = useState(readCurrentId);

  useEffect(() => {
    let active = true;
    listWorkouts()
      .then((r) => active && setRows(r))
      .catch((err) => active && setLoadError(err.message || "Couldn't load your workouts."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Workouts saved on the create screens are picked up when you come back to My workouts.
  const refresh = () =>
    listWorkouts()
      .then((r) => {
        setRows(r);
        setLoadError("");
      })
      .catch((err) => setLoadError(err.message || "Couldn't load your workouts."));

  const go = (nextView, nextMode = createMode) => {
    if (nextView === "mine" && view !== "mine") refresh();
    if (nextView === "create") setSeen((prev) => ({ ...prev, [nextMode]: true }));
    if (nextView === "create" && nextMode !== "ai") setAiIntent(null);
    setView(nextView);
    setCreateMode(nextMode);
  };

  const plans = useMemo(() => rows.map((r) => toSchedulePlan(r, today)), [rows, today]);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId),
    [plans, selectedPlanId]
  );

  // The plan the weekly schedule shows: the one you picked, else the most relevant unfinished plan.
  const currentPlan = useMemo(
    () =>
      plans.find((p) => p.id === currentId) ??
      plans.find((p) => p.status === "In Progress") ??
      plans.find((p) => p.status === "Active") ??
      plans.find((p) => p.status === "Upcoming") ??
      plans[0] ??
      null,
    [plans, currentId]
  );

  const makeCurrent = (id) => {
    setCurrentId(id);
    writeCurrentId(id);
  };

  const startSession = (plan, day) =>
    onStartSession?.({
      runId: plan.id,
      planName: plan.name,
      date: day.date,
      exercises: day.exercises.map((e) => ({
        id: e.id,
        name: e.name,
        sets: e.sets,
        reps: e.reps,
        completed: Boolean(e.completed),
      })),
    });

  const handleManualSaved = (row) => {
    setRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
    makeCurrent(row.id);
    setView("mine");
  };

  const burnupData = useMemo(() => buildBurnupSeries(activePlan), [activePlan]);
  const stats = useMemo(() => planStats(activePlan), [activePlan]);
  const sortedDays = useMemo(() => sortDays(activePlan?.days || []), [activePlan]);

  const handleToggle = async (dateStr, exerciseId) => {
    const row = rows.find((r) => r.id === selectedPlanId);
    const exercise = daysOf(row)
      .find((d) => d.date === dateStr)
      ?.exercises.find((e) => e.id === exerciseId);
    if (!exercise) return;

    const next = !exercise.completed;
    const patch = (completed) =>
      setRows((prev) =>
        prev.map((r) =>
          r.id !== row.id
            ? r
            : {
                ...r,
                plan_snapshot: daysOf(r).map((d) =>
                  d.date !== dateStr
                    ? d
                    : {
                        ...d,
                        exercises: d.exercises.map((e) => (e.id === exerciseId ? { ...e, completed } : e)),
                      }
                ),
              }
        )
      );

    setActionError("");
    patch(next);
    onToggleExercise?.(dateStr, exerciseId, next);
    try {
      const updated = await setExerciseCompleted(row, exerciseId, next);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      patch(!next);
      setActionError(err.message || "Couldn't save your progress.");
    }
  };

  const beginEdit = (plan) => {
    const draft = draftFromPlan(plan);
    setEditDraft(draft);
    setEditOriginal(JSON.stringify(draft));
    setEditError("");
  };
  const editPlan = (plan) => {
    if (plan.editable) return openInGenerator(plan.id, "edit");
    setSelectedPlanId(plan.id);
    beginEdit(plan);
  };
  const openInGenerator = (id, mode = "view") => {
    setAiIntent({ id, mode });
    setSelectedPlanId(null);
    setEditDraft(null);
    setSeen((prev) => ({ ...prev, ai: true }));
    setCreateMode("ai");
    setView("create");
  };
  const openPlan = (plan) => openInGenerator(plan.id, "view");

  const editDirty = Boolean(editDraft) && JSON.stringify(editDraft) !== editOriginal;
  const cancelEdit = () => {
    if (editDirty && !window.confirm("Discard your unsaved changes?")) return;
    setEditDraft(null);
    setEditError("");
  };
  const leaveDetail = () => {
    if (editDirty && !window.confirm("Discard your unsaved changes?")) return;
    setEditDraft(null);
    setEditError("");
    setSelectedPlanId(null);
  };

  const saveEdit = async () => {
    const cleaned = cleanPlanDraft(editDraft);
    const problem = validatePlanDraft(cleaned);
    if (problem) return setEditError(problem);
    const row = rows.find((r) => r.id === editDraft.id);
    if (!row) return setEditError("That workout no longer exists.");

    setSavingEdit(true);
    setEditError("");
    try {
      const updated = await updatePlanDays(row, cleaned);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditDraft(null);
    } catch (err) {
      setEditError(err.message || "Couldn't save your changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  const askDelete = (plan) => {
    setDeleteError("");
    setPendingDelete(plan);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteWorkout(pendingDelete.id);
      setRows((prev) => prev.filter((r) => r.id !== pendingDelete.id));
      if (selectedPlanId === pendingDelete.id) {
        setSelectedPlanId(null);
        setEditDraft(null);
      }
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(err.message || "Couldn't delete the workout.");
    } finally {
      setDeleting(false);
    }
  };

  const cancelDelete = () => setPendingDelete(null);

  const addedStarterIds = useMemo(
    () => new Set(rows.map((r) => r.meta?.starterId).filter(Boolean)),
    [rows]
  );
  const allStartersAdded = STARTER_PLANS.every((p) => addedStarterIds.has(p.id));

  const openStarter = () => {
    setStarterError("");
    setStarterOpen(true);
  };
  const closeStarter = () => setStarterOpen(false);

  const addStarters = async (ids) => {
    setAddingStarter(true);
    setStarterError("");
    try {
      const picked = STARTER_PLANS.filter((p) => ids.includes(p.id)).map((p) => instantiateStarter(p, today));
      await createStarterWorkouts(picked);
      setRows(await listWorkouts());
      setStarterOpen(false);
    } catch (err) {
      setStarterError(err.message || "Couldn't add the starter plans.");
    } finally {
      setAddingStarter(false);
    }
  };

  const todayIndex = burnupData.findIndex((d) => d.date >= today);
  const todayLabel = todayIndex >= 0 ? burnupData[todayIndex].dateLabel : null;

  const inDetail = view === "mine" && Boolean(selectedPlanId && activePlan);

  return (
    <div className="ws-page" data-device={isMobile ? "mobile" : "desktop"}>
      {!inDetail && (
        <div className="ws-hub-top">
          <header className="ws-hub-head">
            <p className="ws-eyebrow">Training · Plans and schedule</p>
            <h1 className="ws-hub-title">{view === "mine" ? "Your workouts" : "Create a workout"}</h1>
            <p className="ws-subtitle">
              {view === "mine"
                ? "Your schedule and saved routines in one place."
                : "Pick your own exercises, or let the AI generator build a plan for you."}
            </p>
          </header>
          <div className="ws-hub-pills">
            {view === "create" && (
              <PillToggle
                label="Create mode"
                options={CREATE_OPTIONS}
                value={createMode}
                onChange={(m) => go("create", m)}
              />
            )}
            <PillToggle
              label="Workouts view"
              options={VIEW_OPTIONS}
              value={view}
              onChange={(v) => go(v)}
            />
          </div>
        </div>
      )}

      {inDetail ? (
        <div className="ws-detail-view">
          <button type="button" className="ws-back-btn" onClick={leaveDetail}>
            ← Back to Workout Presets Grid
          </button>

          <header className="ws-header ws-detail-head">
            <div>
              <div className="ws-header-dates">
                {formatShort(activePlan.startDate)} – {formatShort(activePlan.endDate)}
              </div>
              <h1 className="ws-header-title">{activePlan.name}</h1>
            </div>
            <div className="ws-detail-actions">
              {activePlan.editable && !editDraft && (
                <button type="button" className="ws-open-btn" onClick={() => openPlan(activePlan)}>
                  Open in AI Workout →
                </button>
              )}
              <WorkoutOptionsMenu
                label={`Options for ${activePlan.name}`}
                onEdit={editDraft ? undefined : () => editPlan(activePlan)}
                onDelete={() => askDelete(activePlan)}
              />
            </div>
          </header>
          {actionError && (
            <p className="ws-error" role="alert">
              {actionError}
            </p>
          )}

          <div className="ws-grid">
            <section className="ws-card ws-chart-card">
              <div className="ws-chart-card-header">
                <h2 className="ws-card-title">Progress</h2>
                <div className="ws-chart-stats">
                  {stats.done} / {stats.total} exercises · {stats.pct}%
                </div>
              </div>

              <div className="ws-chart-area">
                <ResponsiveContainer>
                  <ComposedChart
                    data={burnupData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.green} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={CHART_COLORS.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis
                      dataKey="dateLabel"
                      tick={{ fontSize: 12, fill: CHART_COLORS.tickText }}
                      axisLine={{ stroke: CHART_COLORS.axisLine }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: CHART_COLORS.tickText }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    {todayLabel && (
                      <ReferenceLine
                        x={todayLabel}
                        stroke={CHART_COLORS.orange}
                        strokeDasharray="4 4"
                        label={{
                          value: "Today",
                          position: "top",
                          fill: CHART_COLORS.orange,
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="target"
                      stroke={CHART_COLORS.greyLine}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                      name="Scheduled"
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      stroke={CHART_COLORS.green}
                      strokeWidth={2.5}
                      fill="url(#completedFill)"
                      dot={{ r: 3, fill: CHART_COLORS.green, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                      name="Completed"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="ws-legend">
                <Legend swatch={CHART_COLORS.green} label="Completed" />
                <Legend swatch={CHART_COLORS.greyLine} dashed label="Scheduled" />
              </div>
            </section>

            {editDraft && editDraft.id === activePlan.id ? (
              <PlanEditor
                draft={editDraft}
                onChange={setEditDraft}
                onSave={saveEdit}
                onCancel={cancelEdit}
                saving={savingEdit}
                error={editError}
              />
            ) : (
              <ExercisePanel days={sortedDays} today={today} onToggle={handleToggle} />
            )}
          </div>
        </div>
      ) : view === "mine" ? (
        <div className="ws-dashboard-layout ws-dashboard-layout--hub">
          <div className="ws-left-col">
            {currentPlan ? (
              <WeeklySchedule
                key={currentPlan.id}
                plan={currentPlan}
                today={today}
                onStartSession={startSession}
                onNewPlan={() => go("create", "manual")}
              />
            ) : (
              <section className="ws-card ws-sched ws-sched--empty">
                <h2 className="ws-sched-title">Weekly schedule</h2>
                <p className="ws-subtitle">
                  {loading
                    ? "Loading your schedule…"
                    : "Your current plan's week will show up here once you have a workout."}
                </p>
                {!loading && !isGuest && (
                  <button type="button" className="ws-open-btn" onClick={() => go("create", "manual")}>
                    Create a workout
                  </button>
                )}
              </section>
            )}
          </div>

          <section className="ws-presets-section">
            <header className="ws-section-head ws-saved-head">
              <div>
                <h2 className="ws-sched-title">Saved workouts</h2>
                <p className="ws-subtitle">Open a workout for its progress and log, or use ⋯ to edit or delete it.</p>
              </div>
              <div className="ws-section-actions">
                {plans.length > 0 && (
                  <span className="ws-saved-count">
                    {plans.length} plan{plans.length === 1 ? "" : "s"}
                  </span>
                )}
                {!isGuest && (
                  <button type="button" className="ws-open-btn ws-open-btn--ghost" onClick={openStarter} disabled={allStartersAdded && !loading}>
                    {allStartersAdded && !loading ? "Starter kit added" : "+ Starter kit"}
                  </button>
                )}
              </div>
            </header>

            {actionError && !selectedPlanId && (
              <p className="ws-error" role="alert">
                {actionError}
              </p>
            )}

            {plans.length === 0 && (
              <div className="ws-empty">
                {loading ? (
                  <p>Loading your workouts…</p>
                ) : loadError ? (
                  <p className="ws-error" role="alert">{loadError}</p>
                ) : isGuest ? (
                  <p>Guests can't save workouts. Sign in to build and keep your plans.</p>
                ) : (
                  <>
                    <p>No workouts yet. Build your own by hand or with AI, or start from a ready-made plan.</p>
                    <div className="ws-empty-actions">
                      <button type="button" className="ws-open-btn" onClick={() => go("create", "ai")}>
                        Build one with the AI generator →
                      </button>
                      <button type="button" className="ws-open-btn ws-open-btn--ghost" onClick={openStarter}>
                        Browse the starter kit
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="ws-presets-grid">
              {plans.map((plan) => {
                const s = planStats(plan);
                return (
                  <div
                    key={plan.id}
                    className="ws-preset-card"
                    onClick={() => setSelectedPlanId(plan.id)}
                  >
                    <div className="ws-preset-top">
                      <div className="ws-preset-icon">{plan.icon}</div>
                      <div className="ws-preset-top-actions">
                        {plan.id === currentPlan?.id ? (
                          <span className="ws-current-chip">Current plan</span>
                        ) : (
                          <span className={`ws-status-badge ws-status-badge--${plan.status.toLowerCase().replace(" ", "-")}`}>
                            {plan.status}
                          </span>
                        )}
                        <WorkoutOptionsMenu
                          label={`Options for ${plan.name}`}
                          onEdit={() => editPlan(plan)}
                          onDelete={() => askDelete(plan)}
                        />
                      </div>
                    </div>

                    <div className="ws-preset-body">
                      <span className="ws-preset-category">{plan.category}</span>
                      <h3 className="ws-preset-name">
                        <button type="button" className="ws-preset-open" onClick={() => setSelectedPlanId(plan.id)}>
                          {plan.name}
                        </button>
                      </h3>
                      <p className="ws-preset-sub">{plan.subtitle}</p>
                    </div>

                    <div className="ws-preset-footer">
                      <div className="ws-preset-progress-info">
                        <span>Progress</span>
                        <span>{s.pct}%</span>
                      </div>
                      <div className="ws-progress-bar">
                        <div
                          className="ws-progress-fill"
                          style={{ width: `${s.pct}%` }}
                        ></div>
                      </div>
                      <div className="ws-preset-count">
                        {s.done} / {s.total} completed
                        {plan.id !== currentPlan?.id && (
                          <button
                            type="button"
                            className="ws-make-current"
                            onClick={(e) => {
                              e.stopPropagation();
                              makeCurrent(plan.id);
                            }}
                          >
                            Make current
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {seen.manual && (
        <div className="ws-create" hidden={!(view === "create" && createMode === "manual")}>
          <ManualWorkoutBuilder isGuest={isGuest} onSaved={handleManualSaved} />
        </div>
      )}
      {seen.ai && (
        <div className="ws-create ws-create--ai" hidden={!(view === "create" && createMode === "ai")}>
          <AIWorkoutPage embedded intent={aiIntent} isGuest={isGuest} />
        </div>
      )}

      {starterOpen && (
        <StarterKitDialog
          addedIds={addedStarterIds}
          busy={addingStarter}
          error={starterError}
          onAdd={addStarters}
          onCancel={closeStarter}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete “${pendingDelete?.name ?? ""}”?`}
        message="This permanently removes the workout and its progress. It can't be undone."
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  );
}


