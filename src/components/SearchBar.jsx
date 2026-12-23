import { Loader2, Search, X } from "lucide-react";

const SEARCH_TYPES = [
  { id: "all", label: "All" },
  { id: "video", label: "Videos" },
  { id: "playlist", label: "Playlists" },
  { id: "channel", label: "Channels" },
];

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  isLoading,
  provider,
  searchType,
  onChangeSearchType,
}) {
  const isDisabled = !provider?.available;
  const trimmed = value.trim();

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isDisabled || !trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <section className="mx-auto w-full max-w-3xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={isDisabled}
            placeholder={
              isDisabled
                ? `${provider?.name || "Selected provider"} search is unavailable`
                : `Search ${provider?.name || "videos, playlists, or channels"}...`
            }
            aria-label="Search videos, playlists, or channels"
            className="h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-12 pr-10 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] shadow-sm transition-all duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-60"
          />
          {value && !isDisabled && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              aria-label="Clear search input"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={isDisabled || !trimmed || isLoading}
          className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 text-sm font-medium text-white shadow-sm transition-all duration-150 hover:bg-[var(--accent-hover)] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-page)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Searching</span>
            </>
          ) : (
            <span>Search</span>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Result type filter"
        >
          {SEARCH_TYPES.map((item) => {
            const active = searchType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isDisabled}
                onClick={() => onChangeSearchType(item.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              provider?.available
                ? provider.configured === false
                  ? "bg-amber-500"
                  : "bg-emerald-500"
                : "bg-zinc-400 dark:bg-zinc-500"
            }`}
            aria-hidden="true"
          />
          <span>
            Provider:{" "}
            <strong className="font-medium text-[var(--text-primary)]">
              {provider?.name || "Unknown"}
            </strong>
            {!provider?.available && " — Unavailable"}
            {provider?.available &&
              provider.configured === false &&
              " — API key not configured"}
          </span>
        </div>
      </div>
    </section>
  );
}
