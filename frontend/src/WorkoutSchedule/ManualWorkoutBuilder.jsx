import { useState } from "react";
import PlanEditor from "./PlanEditor";
import { createPlanWorkout } from "../services/workoutService";
import { cleanPlanDraft, localToday, newId, validatePlanDraft } from "../lib/workoutPlan";

const blankDraft = () => ({
  id: null,
  name: "",
  days: [
    {
      date: localToday(),
      label: "Day 1",
      exercises: [{ id: newId(), name: "", sets: 3, reps: "10", completed: false }],
    },
  ],
});

/**
 * ManualWorkoutBuilder
 * Build a workout by hand: pick exercises, sets and reps for one or more days, then save it.
 * Reuses the same day-by-day editor as editing a saved workout.
 *
 * Props: isGuest, onSaved(row) called after the workout is stored.
 */
export default function ManualWorkoutBuilder({ isGuest = false, onSaved }) {
  const [draft, setDraft] = useState(blankDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (isGuest) return setError("Sign in with an account to save workouts.");
    const cleaned = cleanPlanDraft(draft);
    const problem = validatePlanDraft(cleaned);
    if (problem) return setError(problem);

    const exerciseCount = cleaned.days.reduce((n, d) => n + d.exercises.length, 0);
    setSaving(true);
    setError("");
    try {
      const row = await createPlanWorkout({
        name: cleaned.name,
        days: cleaned.days,
        meta: {
          source: "manual",
          category: "Custom",
          icon: "📝",
          subtitle: `${cleaned.days.length} day${cleaned.days.length === 1 ? "" : "s"} · ${exerciseCount} exercises`,
        },
      });
      setDraft(blankDraft());
      onSaved?.(row);
    } catch (err) {
      setError(err.message || "Couldn't save your workout.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ws-create-manual">
      {isGuest && <p className="ws-subtitle">Guests can build a workout here, but signing in is required to save it.</p>}
      <PlanEditor
        draft={draft}
        onChange={setDraft}
        onSave={save}
        onCancel={() => {
          setDraft(blankDraft());
          setError("");
        }}
        saving={saving}
        error={error}
        title="New workout"
        saveLabel="Save workout"
        cancelLabel="Clear"
      />
    </div>
  );
}
