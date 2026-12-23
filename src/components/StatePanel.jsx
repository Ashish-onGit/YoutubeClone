export default function StatePanel({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = "neutral",
}) {
  const iconStyles = {
    neutral: "bg-[var(--bg-muted)] text-[var(--text-secondary)]",
    error: "bg-red-500/10 text-red-600 dark:text-red-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="mx-auto mt-10 flex max-w-lg flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-11 text-center shadow-sm">
      {Icon && (
        <div
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${iconStyles[tone] || iconStyles.neutral}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h2 className="text-base font-semibold text-[var(--text-primary)]">
        {title}
      </h2>
      {description && (
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
