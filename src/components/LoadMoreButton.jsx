import { Loader2 } from "lucide-react";

export default function LoadMoreButton({
  onClick,
  isLoading = false,
  label = "Load more",
  error = null,
}) {
  return (
    <div className="mt-8 flex flex-col items-center gap-2">
      {error && (
        <p className="text-center text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={isLoading}
        className="inline-flex min-w-[156px] items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-2.5 text-sm font-medium text-[var(--text-primary)] shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading...</span>
          </>
        ) : (
          <span>{error ? "Retry load more" : label}</span>
        )}
      </button>
    </div>
  );
}
