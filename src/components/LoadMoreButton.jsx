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
        className="glass-card inline-flex min-w-[160px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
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
