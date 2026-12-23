import { ListVideo, Play, UserRound } from "lucide-react";

export default function VideoCard({ video, onSelect }) {
  const itemType = video.type || "video";
  const isChannel = itemType === "channel";
  const isPlaylist = itemType === "playlist";

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[var(--bg-muted)]">
        {isChannel ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            {video.thumbnail ? (
              <img
                src={video.thumbnail}
                alt={video.title}
                loading="lazy"
                className="h-24 w-24 rounded-full border border-[var(--border-subtle)] object-cover transition-transform duration-200 group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <UserRound className="h-10 w-10" />
              </div>
            )}
          </div>
        ) : video.thumbnail ? (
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

        {(isPlaylist || isChannel) && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-medium text-white">
            {isPlaylist ? (
              <>
                <ListVideo className="h-3.5 w-3.5" />
                <span>Playlist</span>
              </>
            ) : (
              <>
                <UserRound className="h-3 w-3" />
                <span>Channel</span>
              </>
            )}
          </span>
        )}

        {!isChannel && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)]">
          {video.title}
        </h3>
        {!isChannel && (
          <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
            {video.channelName}
          </p>
        )}
        {video.description && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {video.description}
          </p>
        )}
        {isChannel && (
          <span className="mt-auto pt-1 text-xs font-medium text-[var(--accent)]">
            View latest videos →
          </span>
        )}
      </div>
    </button>
  );
}
