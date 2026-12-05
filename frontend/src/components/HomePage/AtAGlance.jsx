/**
 * AtAGlance
 * ---------------------------------------------------------------------------
 * Three-stat summary row (workouts completed, total reps, form score) and a
 * shortcut to the form guides.
 *
 * Data source: all three stats and the sync status are mock. Replace with
 * GET /api/stats/summary; the "+N this week" / "On track" notes should come
 * from the same payload (e.g. a `delta` field per stat).
 *
 * @param {Object} props
 * @param {(page: string) => void} [props.onNavigate] - App-level navigation
 *   (the "Open form guides" link goes to the exercise library).
 */

export default function AtAGlance({ onNavigate }) {
  // TODO(api): replace with GET /api/stats/summary
  return (
    <section className="card">
      <div className="card-header">
        <h3>At a glance</h3>
        <span className="card-meta">Weekly preview</span>
      </div>
      <div className="glance-grid">
        <div className="glance-item">
          <p className="glance-label">Workouts</p>
          <p className="glance-value">4 / 5</p>
          <p className="glance-note">On track</p>
        </div>
        <div className="glance-item">
          <p className="glance-label">Total reps</p>
          <p className="glance-value">286</p>
          <p className="glance-note glance-note--up">+32 this week</p>
        </div>
        <div className="glance-item">
          <p className="glance-label">Form score</p>
          <p className="glance-value">88%</p>
          <p className="glance-note glance-note--up">+6 points</p>
        </div>
      </div>
      <div className="glance-cta">
        <span>Want to improve a movement?</span>
        <button type="button" className="link" onClick={() => onNavigate?.("exercises")}>
          Open form guides →
        </button>
      </div>
    </section>
  );
}
