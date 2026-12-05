import { useRef, useState } from "react";
import CameraPage from "../Camera/CameraPage";
import useCameraProgress from "../Camera/useCameraProgress";
import { firstPendingExercise, trackingMovement } from "../lib/scheduledSession.js";
import ExercisesPage from "../Exercises/ExercisesPage";
import "./ExerciseHub.css";

/**
 * ExerciseHub
 * ---------------------------------------------------------------------------
 * The "Exercise" tab. A two-way toggle at the top switches between:
 *   - Camera:    the live camera / rep-counting page (CameraPage)
 *   - Exercises: the searchable exercise library (ExercisesPage)
 *
 * What survives a switch:
 *   - Camera progress (selected movement, unsaved rep count, last save error)
 *     lives in useCameraProgress() HERE, not inside CameraPage, so it is kept
 *     while CameraPage is unmounted. Saved sets live in App (`history`).
 *   - CameraPage is unmounted while you're on the library on purpose: that
 *     releases the webcam (camera light off) and stops pose tracking, so reps
 *     can't be counted in the background. Press "Start camera" to resume.
 *   - The library stays mounted (just hidden) once opened, so its search text,
 *     filters, "show more" state and open exercise are all still there.
 *
 * @param {Object} props
 * @param {"camera"|"library"} [props.initialView="camera"] - Which view opens first.
 * @param {Array}    [props.history]    - Saved sets this session (from App).
 * @param {Function} [props.onSaveSet]  - Called with a record when a set is saved.
 * @param {Function} [props.onNavigate] - App-level page navigation.
 * @param {Object}   [props.session]    - Passed through to CameraPage.
 */

const VIEWS = [
  { key: "camera", label: "Camera" },
  { key: "library", label: "Exercises" },
];

export default function ExerciseHub({ initialView = "camera", history, onSaveSet, onNavigate, session, onPlanExerciseComplete }) {
  const [view, setView] = useState(initialView);
  const [libraryOpened, setLibraryOpened] = useState(initialView === "library");
  const initialExercise = firstPendingExercise(session);
  const progress = useCameraProgress(initialExercise ? trackingMovement(initialExercise.name) : "Squat", initialExercise?.id ?? null);

  const tabRefs = useRef({});

  function switchTo(next) {
    if (next === view) return;
    if (next === "library") setLibraryOpened(true);
    setView(next);
  }

  function onKeyDown(event) {
    const index = VIEWS.findIndex((v) => v.key === view);
    let nextIndex = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % VIEWS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + VIEWS.length) % VIEWS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = VIEWS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = VIEWS[nextIndex].key;
    switchTo(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="hub">
      <div
        className="hub-toggle"
        role="tablist"
        aria-label="Exercise view"
        data-active={view}
        onKeyDown={onKeyDown}
      >
        <span className="hub-toggle-thumb" aria-hidden="true" />
        {VIEWS.map(({ key, label }) => (
          <button
            key={key}
            ref={(node) => { tabRefs.current[key] = node; }}
            type="button"
            role="tab"
            id={`hub-tab-${key}`}
            aria-selected={view === key}
            aria-controls={`hub-panel-${key}`}
            tabIndex={view === key ? 0 : -1}
            className="hub-toggle-btn"
            onClick={() => switchTo(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className="hub-panel"
        role="tabpanel"
        id="hub-panel-camera"
        aria-labelledby="hub-tab-camera"
        hidden={view !== "camera"}
      >
        {view === "camera" && (
          <CameraPage
            history={history}
            onSaveSet={onSaveSet}
            onNavigate={onNavigate}
            session={session}
            onPlanExerciseComplete={onPlanExerciseComplete}
            progress={progress}
          />
        )}
      </div>

      <div
        className="hub-panel"
        role="tabpanel"
        id="hub-panel-library"
        aria-labelledby="hub-tab-library"
        hidden={view !== "library"}
      >
        {libraryOpened && <ExercisesPage />}
      </div>
    </div>
  );
}
