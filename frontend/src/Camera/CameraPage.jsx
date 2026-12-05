import { useState } from "react";
import BrowserCamera from "../components/LiveForm/BrowserCamera";
import { logCompletedSet } from "../lib/workoutLog";
import useCameraProgress from "./useCameraProgress";
import { firstPendingExercise, trackingMovement, linkedSetContext } from "../lib/scheduledSession.js";
import "./CameraPage.css";

//keep the workout layout while the camera worker handles pose tracking in the browser
const EXERCISE_OPTIONS = [
  { value: "Push-Up", label: "Push-ups" },
  { value: "Pull-Up", label: "Pull-ups" },
  { value: "Squat", label: "Squats" },
  { value: "Sit-Up", label: "Sit-ups" },
];

// `progress` (from useCameraProgress) is optional. ExerciseHub passes it in so the
// rep count and selected movement survive this page being unmounted; without it
// the page keeps that state itself, exactly as before.
export default function CameraPage({ history = [], onSaveSet, session, onNavigate, progress, onPlanExerciseComplete }) {
  const initialExercise = firstPendingExercise(session);
  const ownProgress = useCameraProgress(initialExercise ? trackingMovement(initialExercise.name) : "Squat", initialExercise?.id ?? null);
  const {
    planExerciseId, setPlanExerciseId,
    currentExercise, setCurrentExercise,
    repCount, setRepCount,
    recordingError, setRecordingError,
    cameraSession, setCameraSession,
  } = progress ?? ownProgress;
  const [saving, setSaving] = useState(false);
  const scheduledExercise = session?.exercises?.find((exercise) => exercise.id === planExerciseId);
  const context = linkedSetContext(session, planExerciseId);
  const sessionBlocked = Boolean(session && !context);

  const selectScheduledExercise = (id) => {
    const next = session.exercises.find((exercise) => exercise.id === id);
    if (!next || next.completed || saving) return;
    if (repCount > 0 && !window.confirm("Discard the unsaved reps for this exercise?")) return;
    setPlanExerciseId(id);
    setCurrentExercise(trackingMovement(next.name));
    setRepCount(0);
    setRecordingError("");
    setCameraSession((value) => value + 1);
  };

  const incrementReps = () => { if (!saving && !sessionBlocked) setRepCount((count) => count + 1); };
  const decrementReps = () => setRepCount((count) => Math.max(0, count - 1));

  const handleFinishWorkout = async () => {
    if (repCount === 0 || saving || sessionBlocked) return;
    const record = {
      id: Date.now(), exercise: scheduledExercise?.name ?? currentExercise, reps: repCount,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setSaving(true);
    setRecordingError("");
    // Freestyle keeps its original local-history fallback; a scheduled set
    // stays unsaved until its account insert succeeds.
    if (!context) {
      onSaveSet?.(record);
      setRepCount(0);
      setCameraSession((value) => value + 1);
    }
    try {
      const result = await logCompletedSet({ exercise: record.exercise, reps: record.reps, session: context });
      if (context) {
        onSaveSet?.(record);
        setRepCount(0);
        setCameraSession((value) => value + 1);
        if (result.exerciseCompleted || result.setNumber >= Number(scheduledExercise.sets)) {
          onPlanExerciseComplete?.(context.runId, context.planExerciseId);
        }
        if (result.progressError) {
          setRecordingError("Set saved, but workout progress could not sync. Return to Workouts to review progress before continuing: " + result.progressError);
        }
      }
    } catch (error) {
      setRecordingError(context
        ? "Could not save this scheduled set. Your reps are retained so you can retry: " + error.message
        : "Set saved in session history, but not to your account: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cam">
      <header className="page-header">
        <div>
          <p className="page-header-date">Live workout space</p>
          <h1 className="page-header-title">{scheduledExercise?.name ?? currentExercise} Training</h1>
          {session && <p className="cam-tracking-status">{session.planName} · {session.date}</p>}
        </div>
      </header>

      <div className="cam-grid">
        <section className="cam-video" aria-label="Camera stream">
          <div className="cam-video-bar">
            <span>Movement capture</span>
          </div>
          <div className="cam-video-stage">
            <BrowserCamera
              exercise={currentExercise}
              resetToken={cameraSession}
              onRep={incrementReps}
            />
          </div>
        </section>

        <section className="card cam-tracker">
          {session ? (
            <div className="cam-field">
              <label className="cam-label" htmlFor="cam-plan-exercise">Scheduled exercise</label>
              <select id="cam-plan-exercise" className="cam-select" value={planExerciseId ?? ""} disabled={saving} onChange={(e) => selectScheduledExercise(e.target.value)}>
                {session.exercises.map((exercise) => (
                  <option key={exercise.id} value={exercise.id} disabled={exercise.completed && exercise.id !== planExerciseId}>{exercise.name}{exercise.completed ? " (complete)" : ""}</option>
                ))}
              </select>
              {scheduledExercise && <p className="cam-tracking-status">Target: {scheduledExercise.sets} sets × {scheduledExercise.reps}{scheduledExercise.completed ? " · complete" : ""}</p>}
              <button type="button" className="cam-btn cam-btn--ghost" disabled={saving} onClick={() => {
                if (!repCount || window.confirm("Discard unsaved reps and return to Workouts?")) onNavigate?.("workouts");
              }}>Back to Workouts</button>
              {sessionBlocked && <p className="cam-tracking-status">Choose an unfinished exercise or return to Workouts.</p>}
            </div>
          ) : <div className="cam-field">
            <label className="cam-label" htmlFor="cam-exercise">Select Target Movement</label>
            <select
              id="cam-exercise"
              className="cam-select"
              value={currentExercise}
              disabled={saving}
              onChange={(e) => {
                setCurrentExercise(e.target.value);
                setRepCount(0);
              }}
            >
              {EXERCISE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>}

          <div className="cam-counter" role="status" aria-live="polite">
            <div className="cam-counter-label">Reps Completed</div>
            <div className="cam-counter-number">{repCount}</div>
          </div>

          <p className="cam-tracking-status">
            {currentExercise === "Squat"
              ? "Face the screen with your feet about shoulder-width apart. Hold both arms out for two seconds, lower them during the five-second countdown, then start at the chime."
              : "Skeleton preview is available. Use Count Rep for this exercise; automatic counting and form checks are not available yet."}
          </p>
          {currentExercise === "Squat" && <p className="cam-tracking-status">
            Colors compare visible knee alignment, sideways torso lean and shoulder/hip balance with your reference. Body posture tints the whole skeleton; knee changes affect that leg. This does not certify perfect form, depth or arm technique.
          </p>}

          <div className="cam-actions">
            <button type="button" className="cam-btn cam-btn--primary" disabled={saving || sessionBlocked} onClick={incrementReps}>
              ＋ Count Rep
            </button>
            <button type="button" className="cam-btn cam-btn--ghost" disabled={!repCount || saving} onClick={decrementReps}>
              － Undo
            </button>
          </div>
          <button type="button" className="cam-btn cam-btn--save" disabled={!repCount || saving || sessionBlocked} onClick={handleFinishWorkout}>
            {saving ? "Saving…" : "Save Completed Set"}
          </button>

          {recordingError && <p className="camera-error" role="alert">{recordingError}</p>}

          <div className="cam-diet-shortcut" style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #eee' }}>
            <button
              type="button"
              className="cam-btn"
              onClick={() => onNavigate?.('AI Dieting')}
              style={{
                width: '100%',
                backgroundColor: '#27ae60',
                color: 'white',
                border: 'none',
                padding: '0.6rem',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <span>🥗 Fuel Your Recovery (AI Diet)</span>
            </button>
          </div>

          <div className="cam-history">
            <div className="cam-history-head">
              <span className="cam-label">📜 Session History Results</span>
              <span className="cam-history-count">{history.length} {history.length === 1 ? "Set" : "Sets"}</span>
            </div>
            {history.length === 0 ? (
              <p className="cam-history-empty">No historical entries recorded for this workout track.</p>
            ) : (
              <ul className="cam-history-list">
                {history.map((log) => (
                  <li key={log.id} className="cam-history-item">
                    <div>
                      <span className="cam-history-name">{log.exercise}</span>
                      <span className="cam-history-time">{log.timestamp}</span>
                    </div>
                    <span className="cam-history-badge">{log.reps} Reps</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
