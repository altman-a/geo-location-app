// Shared classes for the zebra-striped, sticky-header data tables used
// across the dashboard, asset detail, and analytics pages.
export function zebraRowClass(index: number): string {
  return `transition-colors hover:bg-brand-50/60 ${index % 2 === 1 ? "bg-neutral-50/70" : "bg-white"}`;
}

export const STICKY_HEAD_CLASS =
  "table-sticky-head text-xs font-semibold uppercase tracking-wide text-neutral-500 shadow-[0_1px_0_rgba(0,0,0,0.06)]";
