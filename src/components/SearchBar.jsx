import { useEffect, useRef, useState } from "react";
import { Clock, Loader2, Search, X } from "lucide-react";
import { fetchSuggestions } from "../services/api.js";

const SEARCH_TYPES = [
  { id: "all", label: "All" },
  { id: "video", label: "Videos" },
  { id: "playlist", label: "Playlists" },
  { id: "channel", label: "Channels" },
];

const RECENT_STORAGE_KEY = "studyflow-recent-searches";
const MAX_RECENT_SEARCHES = 8;

const readRecentSearches = () => {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item === "string" && item.trim())
      : [];
  } catch {
    return [];
  }
};

const writeRecentSearches = (items) => {
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors (e.g., private browsing limits)
  }
};

function HighlightMatch({ text, query }) {
  const needle = query.trim();
  if (!needle) return text;
  const idx = text.toLowerCase().indexOf(needle.toLowerCase());
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + needle.length);
  const after = text.slice(idx + needle.length);

  return (
    <>
      {before}
      <span className="font-semibold text-[var(--text-primary)]">{match}</span>
      {after}
    </>
  );
}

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

  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  const saveRecentSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      writeRecentSearches(next);
      return next;
    });
  };

  const removeRecentSearch = (term, event) => {
    event.preventDefault();
    event.stopPropagation();
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      writeRecentSearches(next);
      return next;
    });
  };

  const clearRecentSearches = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setRecentSearches([]);
    writeRecentSearches([]);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced live autocomplete suggestions
  useEffect(() => {
    if (isDisabled || !trimmed) {
      setSuggestions([]);
      setActiveIndex(-1);
      return;
    }

    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const controller = new AbortController();
    const timerId = setTimeout(async () => {
      try {
        const items = await fetchSuggestions({
          provider: provider.id,
          query: trimmed,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSuggestions(items);
          setActiveIndex(-1);
        }
      } catch {
        // Ignore aborted or failed suggestion requests silently
      }
    }, 200);

    return () => {
      clearTimeout(timerId);
      controller.abort();
    };
  }, [trimmed, provider?.id, isDisabled]);

  const showingRecent = !trimmed;
  const visibleItems = showingRecent ? recentSearches : suggestions;
  const showDropdown = isOpen && !isDisabled && visibleItems.length > 0;

  const triggerSearch = (query) => {
    const clean = query.trim();
    if (isDisabled || !clean) return;
    skipNextFetchRef.current = true;
    onChange(clean);
    saveRecentSearch(clean);
    setIsOpen(false);
    setActiveIndex(-1);
    setSuggestions([]);
    inputRef.current?.blur();
    onSubmit(clean);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (activeIndex >= 0 && visibleItems[activeIndex]) {
      triggerSearch(visibleItems[activeIndex]);
      return;
    }
    triggerSearch(trimmed);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!showDropdown || visibleItems.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev < visibleItems.length - 1 ? prev + 1 : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : visibleItems.length - 1
      );
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div ref={containerRef} className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)] sm:left-4 sm:h-5 sm:w-5" />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            disabled={isDisabled}
            autoComplete="off"
            placeholder={
              isDisabled
                ? `${provider?.name || "Selected provider"} unavailable`
                : `Search videos, playlists...`
            }
            aria-label="Search videos, playlists, or channels"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            role="combobox"
            className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-11 pr-10 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] shadow-sm backdrop-blur-xl transition-all duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-60 sm:h-12 sm:pl-12 sm:text-base"
          />
          {value && !isDisabled && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setSuggestions([]);
                setActiveIndex(-1);
                inputRef.current?.focus();
                setIsOpen(true);
              }}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              aria-label="Clear search input"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* Suggestions / Recent Searches Dropdown */}
          {showDropdown && (
            <div
              role="listbox"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[55vh] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-solid)]/95 py-1.5 shadow-2xl shadow-purple-950/20 backdrop-blur-2xl"
            >
              {showingRecent && (
                <div className="flex items-center justify-between px-4 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                  <span>Recent searches</span>
                  <button
                    type="button"
                    onMouseDown={clearRecentSearches}
                    className="normal-case tracking-normal text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    Clear all
                  </button>
                </div>
              )}

              <ul>
                {visibleItems.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={`${showingRecent ? "recent" : "sug"}-${item}`}
                      role="option"
                      aria-selected={isActive}
                    >
                      <button
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          triggerSearch(item);
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                          isActive
                            ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {showingRecent ? (
                            <Clock className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          ) : (
                            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          )}
                          <span className="truncate">
                            {showingRecent ? (
                              item
                            ) : (
                              <HighlightMatch text={item} query={trimmed} />
                            )}
                          </span>
                        </span>

                        {showingRecent && (
                          <span
                            role="button"
                            tabIndex={-1}
                            onMouseDown={(event) => removeRecentSearch(item, event)}
                            aria-label={`Remove ${item} from recent searches`}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isDisabled || !trimmed || isLoading}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 px-6 text-sm font-medium text-white shadow-md shadow-purple-600/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-violet-500 hover:to-purple-500 hover:shadow-lg hover:shadow-purple-600/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-page)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 sm:h-12"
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
