import { Inbox, Moon, Sun } from "lucide-react";
import ProviderSelector from "./ProviderSelector.jsx";

export default function Header({
  providers,
  selectedProvider,
  onSelectProvider,
  theme,
  onToggleTheme,
  onLogoClick,
  activeView,
  onSelectView,
}) {
  const isSharedActive = activeView === "shared";

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex min-w-0 shrink items-center gap-2 rounded-xl py-1 pr-1 text-left transition-all duration-150 hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:gap-2.5 sm:pr-2"
          aria-label="StudyFlow home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-md shadow-purple-600/25 transition-transform duration-150 group-hover:scale-105 sm:h-9 sm:w-9">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 sm:h-5 sm:w-5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4.5 9.2L12 5.5L19.5 9.2L12 12.9L4.5 9.2Z"
                fill="currentColor"
              />
              <path
                d="M9.5 14.3L16 17.6L9.5 20.9V14.3Z"
                fill="currentColor"
                fillOpacity="0.82"
              />
            </svg>
          </span>
          <div className="flex min-w-0 flex-col leading-none">
            <span className="truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
              StudyFlow
            </span>
            <span className="hidden text-[10px] font-medium tracking-wide text-[var(--text-muted)] sm:block">
              Focused Learning
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => onSelectView(isSharedActive ? "home" : "shared")}
            aria-current={isSharedActive ? "page" : undefined}
            aria-label="Shared Videos"
            title="Shared Videos"
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium backdrop-blur-md transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3.5 sm:text-sm ${
              isSharedActive
                ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-md shadow-purple-600/25"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
            }`}
          >
            <Inbox className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Shared Videos</span>
          </button>

          {providers.length > 1 && (
            <ProviderSelector
              providers={providers}
              selectedProvider={selectedProvider}
              onSelect={onSelectProvider}
            />
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] backdrop-blur-md transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            title={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
