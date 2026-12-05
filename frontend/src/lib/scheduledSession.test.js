import { test } from "node:test";
import assert from "node:assert/strict";
import { firstPendingExercise, linkedSetContext, trackingMovement } from "./scheduledSession.js";
const session = { runId: "run-1", exercises: [
  { id: "done", name: "Push-Up", completed: true, reps: "10" },
  { id: "squat", name: "Bodyweight Squats", completed: false, reps: "8-12" },
  { id: "plank", name: "Plank", completed: false, reps: "30 sec" },
] };
test("start session selects the first unfinished exercise", () => {
  assert.equal(firstPendingExercise(session).id, "squat");
  assert.equal(firstPendingExercise({ exercises: [] }), null);
});
test("link each set to its actual run and unfinished exercise", () => {
  assert.deepEqual(linkedSetContext(session, "squat"), { runId: "run-1", planExerciseId: "squat", targetReps: 8 });
  assert.deepEqual(linkedSetContext(session, "plank"), { runId: "run-1", planExerciseId: "plank", targetReps: null });
  assert.equal(linkedSetContext(session, "done"), null);
  assert.equal(linkedSetContext(session, "other"), null);
  assert.equal(linkedSetContext(null, "squat"), null);
});
test("only known aliases select a tracker; other exercises stay manual", () => {
  assert.equal(trackingMovement("Bodyweight Squats"), "Squat");
  assert.equal(trackingMovement("Push-ups"), "Push-Up");
  assert.equal(trackingMovement("Jump Squats"), "Jump Squats");
  assert.equal(trackingMovement("Plank"), "Plank");
});
