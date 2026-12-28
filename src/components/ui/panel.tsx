import { useId, type ReactNode } from "react";

/** A titled surface. The only container the dashboard pages use. */
export function Panel({
  title,
  action,
  className = "",
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`min-w-0 rounded-panel border border-border bg-card p-4 sm:p-6 ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-section font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
