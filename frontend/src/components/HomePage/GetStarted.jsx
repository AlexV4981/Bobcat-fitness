/**
 * GetStarted
 * ---------------------------------------------------------------------------
 * Onboarding card: three short steps that point a new user at the pages that
 * matter (profile goals, workouts, form practice).
 *
 * Data source: the steps are static copy. Each button calls `onNavigate` with
 * an App-level page key (see App.jsx): "profile", "workouts", "camera".
 *
 * @param {Object} props
 * @param {(page: string) => void} [props.onNavigate] - App-level navigation.
 */

const STEPS = [
  { title: "Set your goal", desc: "Personalize your training preferences", cta: "Set up →", page: "profile" },
  { title: "Find your workout", desc: "Choose or create a program", cta: "Explore →", page: "workouts" },
  { title: "Practice your form", desc: "Learn the movement before tracking", cta: "Practice →", page: "camera" },
];

export default function GetStarted({ onNavigate }) {
  return (
    <section className="card getstarted" aria-labelledby="getstarted-heading">
      <div className="card-header">
        <h3 id="getstarted-heading">New to Bobcat Fitness?</h3>
        <span className="card-meta">Get started</span>
      </div>
      <p className="getstarted-intro">Three steps to your first workout. No extra pages to learn.</p>
      <ol className="getstarted-steps">
        {STEPS.map(({ title, desc, cta, page }, index) => (
          <li className="getstarted-step" key={page}>
            <span className="getstarted-num" aria-hidden="true">{index + 1}</span>
            <div className="getstarted-text">
              <p className="getstarted-title">{title}</p>
              <p className="getstarted-desc">{desc}</p>
            </div>
            <button type="button" className="btn-chip" onClick={() => onNavigate?.(page)}>
              {cta}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
