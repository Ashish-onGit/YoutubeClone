import { Play, Moon, Sun } from "lucide-react";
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
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-2 text-left transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          aria-label="VideoHub home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <Play className="h-4 w-4 fill-current" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            VideoHub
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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
