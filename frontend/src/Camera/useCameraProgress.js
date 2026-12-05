import { useState } from "react";

/**
 * useCameraProgress
 * ---------------------------------------------------------------------------
 * Everything on the camera page that counts as "progress": the selected
 * movement, the unsaved rep count, the camera reset token and the last save
 * error. Held in a hook so a parent (ExerciseHub) can own it and keep it alive
 * while CameraPage is unmounted, e.g. while the user browses the exercise
 * library. CameraPage also calls this itself as a fallback, so it still works
 * standalone.
 */
export default function useCameraProgress(initialExercise = "Squat", initialPlanExerciseId = null) {
  const [planExerciseId, setPlanExerciseId] = useState(initialPlanExerciseId);
  const [currentExercise, setCurrentExercise] = useState(initialExercise);
  const [repCount, setRepCount] = useState(0);
  const [recordingError, setRecordingError] = useState("");
  const [cameraSession, setCameraSession] = useState(0);
  return {
    planExerciseId, setPlanExerciseId,
    currentExercise, setCurrentExercise,
    repCount, setRepCount,
    recordingError, setRecordingError,
    cameraSession, setCameraSession,
  };
}
