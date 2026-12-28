/** A stepped load trace that spells a W and ends on the latest reading. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 5v14h6v-8h6v8h6V10"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="21" cy="5" r="2.25" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className="size-6 text-primary" />
      <span className="text-section font-semibold tracking-tight">
        Wattline
      </span>
    </span>
  );
}
