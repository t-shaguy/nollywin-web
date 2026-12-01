"use client";
export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={[
        "relative inline-flex h-11 w-[52px] min-h-[44px] min-w-[44px] shrink-0 items-center rounded-full transition-colors duration-200",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        checked ? "bg-brand-gradient" : "bg-secondary border border-border",
      ].join(" ")}
    >
      <span
        className={[
          "inline-block h-[22px] w-[22px] rounded-full bg-white shadow-md transition-transform duration-200 will-change-transform",
          checked ? "translate-x-7" : "translate-x-1",
        ].join(" ")}
      />
    </button>
  );
}
