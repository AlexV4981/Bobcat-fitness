// Only exact, known movement aliases enable a specific tracker. Other plan
// exercises retain their real name and use manual counting, never squat grading.
export function trackingMovement(name) {
  const normalized = String(name ?? "").trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  if (["squat", "squats", "bodyweight squat", "bodyweight squats", "air squat", "air squats", "barbell back squat"].includes(normalized)) return "Squat";
  if (["push up", "push ups", "pushup", "pushups"].includes(normalized)) return "Push-Up";
  if (["pull up", "pull ups", "pullup", "pullups"].includes(normalized)) return "Pull-Up";
  if (["sit up", "sit ups", "situp", "situps"].includes(normalized)) return "Sit-Up";
  return String(name ?? "").trim() || "Manual exercise";
}
export function firstPendingExercise(session) {
  return session?.exercises?.find((exercise) => !exercise.completed) ?? null;
}
export function linkedSetContext(session, id) {
  const exercise = session?.exercises?.find((item) => item.id === id && !item.completed);
  if (!session?.runId || !exercise?.id) return null;
  const reps = String(exercise.reps ?? "").trim();
  const match = /^\d+/.exec(reps);
  const targetReps = match && !/\b(sec(?:ond)?s?|min(?:ute)?s?|hours?)\b/i.test(reps) ? Number(match[0]) : null;
  return { runId: session.runId, planExerciseId: exercise.id, targetReps };
}
