import type { ReactNode } from "react";

export function PageHeader({
  title,
  context,
  children,
}: {
  title: string;
  /** Which account the page is about. */
  context?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:mb-8">
      <div>
        <h1 className="text-title font-semibold">{title}</h1>
        {context === undefined ? null : (
          <p className="text-body text-secondary-foreground">{context}</p>
        )}
      </div>
      {children === undefined ? null : (
        <div className="text-body text-muted-foreground sm:text-right">
          {children}
        </div>
      )}
    </header>
  );
}
