import { Play } from "lucide-react";

export default function VideoCard({ video, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[var(--bg-muted)]">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <Play className="h-8 w-8" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)]">
          {video.title}
        </h3>
        <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
          {video.channelName}
        </p>
        {video.description && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {video.description}
          </p>
        )}
      </div>
    </button>
  );
}
