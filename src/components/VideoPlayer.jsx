import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  ListVideo,
  Loader2,
  Play,
} from "lucide-react";
import { fetchPlaylistDetails } from "../services/api.js";
import { formatCount, formatRelativeTime } from "../utils/format.js";

const getExternalUrl = (item) => {
  if (item.provider !== "youtube") return null;
  if (item.type === "playlist") {
    return `https://www.youtube.com/playlist?list=${encodeURIComponent(item.id)}`;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`;
};

export default function VideoPlayer({
  video,
  onBack,
  backLabel = "Back to results",
}) {
  const isPlaylist = video.type === "playlist";
  const [playlistData, setPlaylistData] = useState(null);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    setPlaylistData(null);

    if (!isPlaylist || video.provider !== "youtube") {
      setPlaylistLoading(false);
      return;
    }

    const controller = new AbortController();
    setPlaylistLoading(true);

    fetchPlaylistDetails({
      provider: video.provider,
      playlistId: video.id,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setPlaylistData(data);
        }
      })
      .catch(() => {
        // Fallback gracefully to the native YouTube videoseries embed
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPlaylistLoading(false);
        }
      });

    return () => controller.abort();
  }, [isPlaylist, video.id, video.provider]);

  const queue = playlistData?.videos || [];
  const activeTrack = isPlaylist && queue[activeIndex] ? queue[activeIndex] : null;

  const getEmbedUrl = () => {
    if (video.provider !== "youtube") return null;
    if (isPlaylist) {
      if (activeTrack) {
        return `https://www.youtube.com/embed/${encodeURIComponent(activeTrack.id)}?list=${encodeURIComponent(video.id)}&autoplay=1&rel=0`;
      }
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(video.id)}&autoplay=1&rel=0`;
    }
    return `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`;
  };

  const embedUrl = getEmbedUrl();
  const displayItem = activeTrack || video;
  const views = formatCount(displayItem.viewCount);
  const published = formatRelativeTime(displayItem.publishedAt);
  const externalUrl = getExternalUrl(video);
  const playlistTitle = playlistData?.playlist?.title || video.title;
  const playlistChannel =
    playlistData?.playlist?.channelName || video.channelName;

  return (
    <section className={`mx-auto w-full ${isPlaylist ? "max-w-7xl" : "max-w-5xl"}`}>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{backLabel}</span>
      </button>

      <div
        className={
          isPlaylist
            ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]"
            : ""
        }
      >
        {/* Main Player Column */}
        <div className="min-w-0">
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
            <div className="relative aspect-video w-full">
              {embedUrl ? (
                <iframe
                  key={embedUrl}
                  src={embedUrl}
                  title={displayItem.title}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-zinc-300">
                  <AlertCircle className="h-8 w-8" />
                  <p className="text-sm">
                    Embedded playback is not supported for provider &ldquo;
                    {video.provider}&rdquo;.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {isPlaylist && (
                  <span className="mb-2 inline-flex items-center gap-1 rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                    <ListVideo className="h-3.5 w-3.5" />
                    <span>Playlist</span>
                  </span>
                )}
                <h1 className="text-lg font-semibold leading-snug text-[var(--text-primary)] sm:text-xl">
                  {displayItem.title}
                </h1>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text-primary)]">
                    {displayItem.channelName}
                  </span>
                  {views && (
                    <>
                      <span aria-hidden="true">•</span>
                      <span>{views} views</span>
                    </>
                  )}
                  {published && (
                    <>
                      <span aria-hidden="true">•</span>
                      <span>{published}</span>
                    </>
                  )}
                </p>
              </div>

              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {displayItem.description && (
              <p className="mt-3 whitespace-pre-line border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {displayItem.description}
              </p>
            )}
          </div>
        </div>

        {/* YouTube-style Playlist Queue Panel */}
        {isPlaylist && (
          <aside className="flex max-h-[600px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="border-b border-[var(--border-subtle)] px-4 py-3.5">
              <h2 className="line-clamp-1 text-base font-bold text-[var(--text-primary)]">
                {playlistTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {playlistChannel}
                {queue.length > 0 && ` • ${activeIndex + 1} / ${queue.length}`}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {playlistLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading playlist videos...</span>
                </div>
              ) : queue.length > 0 ? (
                <ul className="space-y-1">
                  {queue.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={`${item.id}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition-colors ${
                            isActive
                              ? "bg-[var(--bg-muted)]"
                              : "hover:bg-[var(--bg-surface-hover)]"
                          }`}
                        >
                          <span className="mt-5 w-4 shrink-0 text-center text-[11px] font-medium text-[var(--text-muted)]">
                            {isActive ? (
                              <Play className="mx-auto h-3 w-3 fill-current text-[var(--text-primary)]" />
                            ) : (
                              idx + 1
                            )}
                          </span>

                          <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-[var(--bg-muted)]">
                            {item.thumbnail ? (
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                                <Play className="h-4 w-4" />
                              </div>
                            )}
                            {item.duration && (
                              <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-medium tabular-nums text-white">
                                {item.duration}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)]">
                              {item.title}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">
                              {item.channelName}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                  Use the embedded player controls to browse playlist videos.
                </p>
              )}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
