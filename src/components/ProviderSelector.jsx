import { ChevronDown } from "lucide-react";

export default function ProviderSelector({
  providers,
  selectedProvider,
  onSelect,
}) {
  return (
    <div className="relative flex items-center">
      <label htmlFor="provider-select" className="sr-only">
        Search provider
      </label>
      <select
        id="provider-select"
        value={selectedProvider}
        onChange={(event) => onSelect(event.target.value)}
        className="h-9 max-w-[116px] cursor-pointer appearance-none truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-2.5 pr-7 text-xs font-medium text-[var(--text-primary)] backdrop-blur-md transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:max-w-none sm:pl-3 sm:pr-8 sm:text-sm"
      >
        {providers.map((provider) => (
          <option key={provider.id} value={provider.id}>
            {provider.available
              ? provider.name
              : `${provider.name} (Unavailable)`}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[var(--text-secondary)] sm:right-2.5 sm:h-4 sm:w-4" />
    </div>
  );
}
