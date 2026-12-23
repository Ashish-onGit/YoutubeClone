import { Moon, Sun } from "lucide-react";
import ProviderSelector from "./ProviderSelector.jsx";

export default function Header({
  providers,
  selectedProvider,
  onSelectProvider,
  theme,
  onToggleTheme,
  onLogoClick,
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition-all duration-150 hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          aria-label="Kino home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm transition-transform duration-150 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="5.5"
                width="2.4"
                height="13"
                rx="1.2"
                fill="currentColor"
                fillOpacity="0.6"
              />
              <path
                d="M9.5 5.8L19.2 12L9.5 18.2V5.8Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            Kino
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <ProviderSelector
            providers={providers}
            selectedProvider={selectedProvider}
            onSelect={onSelectProvider}
          />

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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
