import { useRef } from "react";

/**
 * PillToggle
 * A segmented pill switch (single choice). Used for My workouts / Create workout and
 * Manual / AI generator.
 *
 * Props: options [{ value, label }], value, onChange(value), label (aria-label), size ("md" | "sm").
 * Left/Right arrow keys move between pills.
 */
export default function PillToggle({ options, value, onChange, label, size = "md" }) {
  const refs = useRef({});

  const onKeyDown = (e, index) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + options.length) % options.length;
    onChange(options[next].value);
    refs.current[options[next].value]?.focus();
  };

  return (
    <div className={`ws-pills ws-pills--${size}`} role="tablist" aria-label={label}>
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[o.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="ws-pill"
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
