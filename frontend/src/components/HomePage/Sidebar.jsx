import NavIcon from "./NavIcon";
import { useDeviceMode } from "../../hooks/useDeviceMode";
import "./Sidebar.css";

/**
 * ExerciseIcon
 * A person in a T-pose (the calibration pose) inside scan brackets, which says
 * "form check / camera" at a glance. Defined here so the sidebar doesn't depend
 * on NavIcon.jsx having a matching entry. Same stroke style as NavIcon.
 */
function ExerciseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* viewfinder corners */}
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      {/* head */}
      <circle cx="12" cy="8.3" r="1.7" />
      {/* arms (T-pose), torso, legs */}
      <path d="M7.5 11.6h9M12 10.2v4.3M12 14.5l-2 3.6M12 14.5l2 3.6" />
    </svg>
  );
}

// Five destinations plus the account avatar (opens Profile). Other pages
// (AI Workout, Exercise library, Profile) are still routable from App.jsx and
// will be reached from inside these pages.
const NAV_ITEMS = [
  { key: "home",       label: "Home",     icon: <NavIcon name="home" /> },
  { key: "workouts",   label: "Workouts", icon: <NavIcon name="workouts" /> },
  { key: "camera",     label: "Exercise", icon: <ExerciseIcon /> }, // existing camera page
  { key: "AI Dieting", label: "AI Diet",  icon: <NavIcon name="nutrition" /> },
  { key: "about-us",   label: "About",    icon: <NavIcon name="about-us" /> },
];

export default function Sidebar({ activePage = "home", onNavigate, initials = "NH" }) {
  const { isMobile } = useDeviceMode();

  return (
    <aside
      className={`sidebar ${isMobile ? "sidebar--mobile" : "sidebar--desktop"}`}
      data-device={isMobile ? "mobile" : "desktop"}
      aria-label="Primary navigation"
    >
      <button
        type="button"
        className={`sidebar-avatar ${activePage === "profile" ? "is-active" : ""}`}
        aria-label="Profile"
        aria-current={activePage === "profile" ? "page" : undefined}
        onClick={() => onNavigate?.("profile")}
      >
        {initials}
      </button>

      <nav className="sidebar-nav" aria-label="Pages">
        {NAV_ITEMS.map(({ key, label, icon }) => (
          <button
            key={key}
            type="button"
            className={`sidebar-nav-item ${activePage === key ? "is-active" : ""}`}
            aria-current={activePage === key ? "page" : undefined}
            aria-label={label}
            onClick={() => onNavigate?.(key)}
          >
            <span className="sidebar-nav-icon">{icon}</span>
            <span className={`sidebar-nav-label ${isMobile ? "sidebar-nav-label--sr" : ""}`}>
              {label}
            </span>
          </button>
        ))}
      </nav>

      <div className="sidebar-streak">
        <span className="sidebar-streak-count">7</span>
        <span className="sidebar-streak-label">{isMobile ? "streak" : "day streak"}</span>
      </div>
    </aside>
  );
}
