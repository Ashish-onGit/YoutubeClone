import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Inbox,
  Link2,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import LoadMoreButton from "./LoadMoreButton.jsx";
import StatePanel from "./StatePanel.jsx";
import {
  addSharedVideo,
  deleteSharedVideo,
  fetchSharedVideos,
} from "../services/api.js";

const formatSharedDate = (isoDate) => {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

function SharedLoadingGrid() {
  return (
    <div
      className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-label="Loading shared videos"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="glass-panel overflow-hidden rounded-2xl"
        >
          <div className="aspect-video w-full animate-pulse bg-[var(--bg-muted)]" />
          <div className="space-y-2.5 p-4">
            <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="mt-3 flex gap-2">
              <div className="h-9 flex-1 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
              <div className="h-9 w-20 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SharedVideosView({
  onBack,
  onOpenVideo,
  pendingSharedUrl,
  pendingShareError,
  onClearPendingShare,
}) {
  const [urlInput, setUrlInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [notification, setNotification] = useState(null); // { type: "success" | "error", message }

  const [videos, setVideos] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [error, setError] = useState(null);

  const listAbortRef = useRef(null);
  const handledShareRef = useRef(null);

  const loadVideos = useCallback(async ({ showSpinner = true } = {}) => {
    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    if (showSpinner) {
      setStatus("loading");
    }
    setError(null);
    setLoadMoreError(null);

    try {
      const data = await fetchSharedVideos({
        page: 1,
        limit: 24,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setVideos(data.videos);
      setTotal(data.total);
      setPage(1);
      setHasMore(data.hasMore);
      setStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setError(err.message || "Failed to load shared videos.");
      setStatus("error");
    } finally {
      if (listAbortRef.current === controller) {
        listAbortRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    loadVideos();
    return () => listAbortRef.current?.abort();
  }, [loadVideos]);

  const saveUrl = useCallback(
    async (rawUrl) => {
      const trimmed = rawUrl.trim();
      if (!trimmed || isSaving) return;

      setIsSaving(true);
      setNotification(null);

      try {
        const result = await addSharedVideo({ url: trimmed });
        setUrlInput("");
        setNotification({
          type: "success",
          message: result.message || "Video saved to Shared Videos.",
        });
        await loadVideos({ showSpinner: false });
      } catch (err) {
        setNotification({
          type: "error",
          message: err.message || "Could not save this video.",
        });
      } finally {
        setIsSaving(false);
      }
    },
    [isSaving, loadVideos]
  );

  // Handle incoming URL shared via Android PWA Share Target or share query params
  useEffect(() => {
    if (pendingShareError) {
      setNotification({
        type: "error",
        message: "No valid YouTube URL was received from the Share menu.",
      });
      onClearPendingShare?.();
      return;
    }

    if (pendingSharedUrl && handledShareRef.current !== pendingSharedUrl) {
      handledShareRef.current = pendingSharedUrl;
      setUrlInput(pendingSharedUrl);
      onClearPendingShare?.();
      saveUrl(pendingSharedUrl);
    }
  }, [pendingSharedUrl, pendingShareError, onClearPendingShare, saveUrl]);

  const handleSubmit = (event) => {
    event.preventDefault();
    saveUrl(urlInput);
  };

  const handleDelete = async (video) => {
    if (deletingId) return;

    setDeletingId(video.id);
    setNotification(null);

    try {
      await deleteSharedVideo({ id: video.id });
      setNotification({
        type: "success",
        message: `Removed "${video.title}" from Shared Videos.`,
      });
      await loadVideos({ showSpinner: false });
    } catch (err) {
      setNotification({
        type: "error",
        message: err.message || "Failed to delete shared video.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleLoadMore = async () => {
    if (!hasMore || isLoadingMore) return;

    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const nextPage = page + 1;
      const data = await fetchSharedVideos({ page: nextPage, limit: 24 });
      setVideos((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const next = [...prev];
        for (const item of data.videos) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            next.push(item);
          }
        }
        return next;
      });
      setTotal(data.total);
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch (err) {
      setLoadMoreError(err.message || "Failed to load more shared videos.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleOpen = (video) => {
    onOpenVideo({
      id: video.videoId,
      type: "video",
      title: video.title,
      description: video.description,
      thumbnail: video.thumbnail,
      channelName: video.channelName,
      provider: video.provider || "youtube",
      publishedAt: video.createdAt,
    });
  };

  return (
    <section className="mx-auto w-full max-w-7xl">
      {/* Top Row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] backdrop-blur-md transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to search</span>
        </button>

        <button
          type="button"
          onClick={() => loadVideos({ showSpinner: true })}
          disabled={status === "loading"}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] backdrop-blur-md transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Add Video Glass Panel */}
      <div className="glass-panel rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              <Inbox className="h-5 w-5 text-[var(--accent)]" />
              <span>Shared Videos</span>
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Paste a YouTube link from any device to save it globally and watch
              it here anytime.
            </p>
          </div>
          {status === "success" && total > 0 && (
            <span className="mt-2 inline-flex w-fit items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] sm:mt-0">
              {total} {total === 1 ? "video saved" : "videos saved"}
            </span>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              disabled={isSaving}
              placeholder="Paste YouTube URL (watch, youtu.be, Shorts, or embed)..."
              aria-label="YouTube video URL"
              className="h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-11 pr-10 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] shadow-sm transition-all duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-soft)] disabled:opacity-60 sm:text-base"
            />
            {urlInput && !isSaving && (
              <button
                type="button"
                onClick={() => setUrlInput("")}
                aria-label="Clear URL input"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving || !urlInput.trim()}
            className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 px-6 text-sm font-medium text-white shadow-md shadow-purple-600/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-violet-500 hover:to-purple-500 hover:shadow-lg hover:shadow-purple-600/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Add Video</span>
              </>
            )}
          </button>
        </form>

        {/* Success / Error Notification */}
        {notification && (
          <div
            role="status"
            className={`mt-4 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
              notification.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 break-words">{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Dismiss notification"
              className="rounded-full p-0.5 opacity-75 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Shared Videos List */}
      {status === "loading" && <SharedLoadingGrid />}

      {status === "error" && (
        <StatePanel
          icon={AlertCircle}
          tone="error"
          title="Unable to load shared videos"
          description={error}
          actionLabel="Try again"
          onAction={() => loadVideos({ showSpinner: true })}
        />
      )}

      {status === "success" && videos.length === 0 && (
        <StatePanel
          icon={Inbox}
          title="No shared videos yet"
          description="Paste a YouTube link above (or share directly from your phone once StudyFlow is installed) to save videos across all your devices."
        />
      )}

      {status === "success" && videos.length > 0 && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((video) => {
              const isDeleting = deletingId === video.id;
              const sharedAt = formatSharedDate(video.createdAt);

              return (
                <article
                  key={video.id}
                  className="glass-card flex flex-col overflow-hidden rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() => handleOpen(video)}
                    className="group relative aspect-video w-full overflow-hidden bg-[var(--bg-muted)] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    aria-label={`Open ${video.title}`}
                  >
                    {video.thumbnail ? (
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                        <Play className="h-8 w-8" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-white opacity-0 transition-all duration-200 group-hover:scale-105 group-hover:opacity-100">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="line-clamp-2 break-words text-sm font-semibold leading-snug text-[var(--text-primary)]">
                      {video.title}
                    </h2>
                    <p className="mt-1 truncate text-xs font-medium text-[var(--text-secondary)]">
                      {video.channelName}
                    </p>
                    {sharedAt && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>Shared {sharedAt}</span>
                      </p>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => handleOpen(video)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Open</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(video)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${video.title}`}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-all duration-150 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <LoadMoreButton
              label="Load more videos"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              error={loadMoreError}
            />
          )}
        </>
      )}
    </section>
  );
}
