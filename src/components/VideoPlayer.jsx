import { ArrowLeft, AlertCircle, ExternalLink, ListVideo } from "lucide-react";

const getEmbedUrl = (video) => {
  if (video.provider === "youtube") {
    if (video.type === "playlist") {
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(video.id)}&autoplay=1&rel=0`;
    }
    return `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`;
  }
  return null;
};

const getExternalUrl = (video) => {
  if (video.provider === "youtube") {
    if (video.type === "playlist") {
      return `https://www.youtube.com/playlist?list=${encodeURIComponent(video.id)}`;
    }
    return `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`;
  }
  return null;
};

export default function VideoPlayer({ video, onBack, backLabel = "Back to results" }) {
  const embedUrl = getEmbedUrl(video);
  const externalUrl = getExternalUrl(video);
  const isPlaylist = video.type === "playlist";

  return (
    <section className="mx-auto w-full max-w-5xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{backLabel}</span>
      </button>

      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
        <div className="relative aspect-video w-full">
          {embedUrl ? (
            <iframe
              key={`${video.type || "video"}-${video.id}`}
              src={embedUrl}
              title={video.title}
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
              {video.title}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
              {video.channelName}
            </p>
          </div>

          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
            >
              <span>Open on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {video.description && (
          <p className="mt-3 whitespace-pre-line border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {video.description}
          </p>
        )}
      </div>
    </section>
  );
}
