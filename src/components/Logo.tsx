export default function Logo({ size = "md", dark = false }: { size?: "sm" | "md"; dark?: boolean }) {
  const iconSize = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const nameSize = size === "sm" ? "text-sm" : "text-base";

  return (
    <div className="flex items-center gap-2.5">
      <div className={`flex ${iconSize} shrink-0 items-center justify-center rounded-lg bg-brand-600`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} className="h-5 w-5">
          <path
            d="M12 2C7.58 2 4 5.58 4 10c0 5.25 7.05 11.32 7.35 11.58a1 1 0 0 0 1.3 0C13 21.32 20 15.25 20 10c0-4.42-3.58-8-8-8Z"
            fill="white"
            stroke="none"
          />
          <circle cx="12" cy="10" r="3" fill="currentColor" stroke="none" className="text-brand-600" />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={`font-extrabold uppercase tracking-tight ${dark ? "text-white" : "text-neutral-900"} ${nameSize}`}
        >
          Asset Tracker
        </div>
        <div
          className={`text-[10px] font-bold uppercase tracking-wider ${dark ? "text-brand-400" : "text-brand-600"}`}
        >
          Live Location Tracking
        </div>
      </div>
    </div>
  );
}
