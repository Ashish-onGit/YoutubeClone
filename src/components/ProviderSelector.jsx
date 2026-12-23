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
        className="h-9 cursor-pointer appearance-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-3 pr-8 text-sm font-medium text-[var(--text-primary)] backdrop-blur-md transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {providers.map((provider) => (
          <option key={provider.id} value={provider.id}>
            {provider.available
              ? provider.name
              : `${provider.name} (Unavailable)`}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[var(--text-secondary)]" />
    </div>
  );
}
