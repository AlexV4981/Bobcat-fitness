import "./HomePage.css";
import { AtAGlance, DailyNutrition, FormReview, GetStarted, PageHeader, Sidebar, WorkoutHero } from "./components/HomePage";

/**
 * Bobcat Fitness — Home page
 *
 * Deliberately small: today's workout + a getting-started checklist, a quick
 * stats / nutrition row, and the form review. Each widget owns its own mock
 * data for now — see the "TODO(api)" comment at the top of each file for where
 * to wire in the real FastAPI endpoint.
 */
export default function HomePage({ userName = "there", onNavigate, onLogout }) {
  return (
    <div className="home">
      <Sidebar onNavigate={onNavigate} onLogout={onLogout} />

      <main className="content">
        <PageHeader userName={userName} />

        <div className="home-rows">
          <div className="home-row home-row--top">
            <WorkoutHero />
            <GetStarted onNavigate={onNavigate} />
          </div>

          <div className="home-row home-row--mid">
            <AtAGlance onNavigate={onNavigate} />
            <DailyNutrition onNavigate={onNavigate} />
          </div>

          <FormReview />
        </div>
      </main>
    </div>
  );
}
