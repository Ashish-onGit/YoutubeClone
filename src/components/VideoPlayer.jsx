import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AppWindow,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  GripHorizontal,
  ListVideo,
  Loader2,
  Maximize2,
  PictureInPicture2,
  Play,
  RefreshCw,
  X,
} from "lucide-react";
import { fetchPlaylistDetails } from "../services/api.js";
import { formatCount, formatRelativeTime } from "../utils/format.js";

const MINI_HEADER_HEIGHT = 36;
const MINI_MIN_WIDTH = 220;
const MINI_MAX_WIDTH = 760;
const MINI_DEFAULT_WIDTH = 360;
const VIEWPORT_MARGIN = 12;

const getInitialMiniWidth = () => {
  if (typeof window === "undefined") return MINI_DEFAULT_WIDTH;
  return clampWidth(window.innerWidth < 640 ? 260 : MINI_DEFAULT_WIDTH);
};

const getExternalUrl = (item) => {
  if (item.provider !== "youtube") return null;
  if (item.type === "playlist") {
    return `https://www.youtube.com/playlist?list=${encodeURIComponent(item.id)}`;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`;
};

const clampWidth = (width) => {
  if (typeof window === "undefined") return MINI_DEFAULT_WIDTH;
  const maxAllowed = Math.max(
    MINI_MIN_WIDTH,
    Math.min(MINI_MAX_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2)
  );
  return Math.min(Math.max(width, MINI_MIN_WIDTH), maxAllowed);
};

const clampPosition = (pos, width) => {
  if (typeof window === "undefined") return pos;
  const height = Math.round((width * 9) / 16) + MINI_HEADER_HEIGHT;
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(pos.x, VIEWPORT_MARGIN), maxX),
    y: Math.min(Math.max(pos.y, VIEWPORT_MARGIN), maxY),
  };
};

const getDefaultPosition = (width) => {
  if (typeof window === "undefined") return { x: 20, y: 20 };
  const height = Math.round((width * 9) / 16) + MINI_HEADER_HEIGHT;
  return clampPosition(
    {
      x: window.innerWidth - width - 20,
      y: window.innerHeight - height - 20,
    },
    width
  );
};

export default function VideoPlayer({
  video,
  isMinimized,
  onToggleMinimize,
  onClose,
  backLabel = "Back to results",
}) {
  const isPlaylist = video.type === "playlist";
  const [playlistData, setPlaylistData] = useState(null);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState(null);
  const [playlistReloadKey, setPlaylistReloadKey] = useState(0);
  const [isQueueExpanded, setIsQueueExpanded] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  // Floating mini-player size & position
  const [miniWidth, setMiniWidth] = useState(getInitialMiniWidth);
  const [miniPos, setMiniPos] = useState(() =>
    getDefaultPosition(getInitialMiniWidth())
  );
  const [interaction, setInteraction] = useState(null); // null | "drag" | "resize-br" | "resize-tl"
  const [isFloatingWindow, setIsFloatingWindow] = useState(false);

  const dragStateRef = useRef(null);
  const pipWindowRef = useRef(null);

  const supportsDocPip =
    typeof window !== "undefined" && "documentPictureInPicture" in window;

  useEffect(() => {
    setActiveIndex(0);
    setPlaylistData(null);
    setPlaylistError(null);
    setIsQueueExpanded(true);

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
        if (controller.signal.aborted) return;
        setPlaylistData(data);
        if (video.initialVideoId && Array.isArray(data?.videos)) {
          const matchIdx = data.videos.findIndex(
            (item) => item.id === video.initialVideoId
          );
          if (matchIdx >= 0) {
            setActiveIndex(matchIdx);
          }
        }
      })
      .catch((err) => {
        if (err.name === "AbortError" || controller.signal.aborted) return;
        setPlaylistError(err.message || "Could not load playlist videos.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPlaylistLoading(false);
        }
      });

    return () => controller.abort();
  }, [isPlaylist, video.id, video.provider, video.initialVideoId, playlistReloadKey]);

  // Keep mini-player within viewport when browser window resizes
  useEffect(() => {
    const handleWindowResize = () => {
      setMiniWidth((prevWidth) => {
        const nextWidth = clampWidth(prevWidth);
        setMiniPos((prevPos) => clampPosition(prevPos, nextWidth));
        return nextWidth;
      });
    };

    window.addEventListener("resize", handleWindowResize);
    return () => window.removeEventListener("resize", handleWindowResize);
  }, []);

  // Re-clamp position whenever entering minimized mode
  useEffect(() => {
    if (isMinimized) {
      setMiniWidth((prevWidth) => {
        const nextWidth = clampWidth(prevWidth);
        setMiniPos((prevPos) => clampPosition(prevPos, nextWidth));
        return nextWidth;
      });
    }
  }, [isMinimized]);

  const handlePointerMove = useCallback((event) => {
    const state = dragStateRef.current;
    if (!state) return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (state.mode === "drag") {
      setMiniPos(
        clampPosition({ x: state.originX + dx, y: state.originY + dy }, state.originWidth)
      );
      return;
    }

    if (state.mode === "resize-br") {
      const nextWidth = clampWidth(state.originWidth + dx);
      setMiniWidth(nextWidth);
      setMiniPos((prev) => clampPosition(prev, nextWidth));
      return;
    }

    if (state.mode === "resize-tl") {
      const nextWidth = clampWidth(state.originWidth - dx);
      const widthDelta = nextWidth - state.originWidth;
      const heightDelta = Math.round((widthDelta * 9) / 16);
      setMiniWidth(nextWidth);
      setMiniPos(
        clampPosition(
          { x: state.originX - widthDelta, y: state.originY - heightDelta },
          nextWidth
        )
      );
    }
  }, []);

  const stopInteraction = useCallback(() => {
    dragStateRef.current = null;
    setInteraction(null);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", stopInteraction);
    window.removeEventListener("pointercancel", stopInteraction);
  }, [handlePointerMove]);

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopInteraction);
      window.removeEventListener("pointercancel", stopInteraction);
    };
  }, [handlePointerMove, stopInteraction]);

  const startInteraction = (mode, event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    dragStateRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      originX: miniPos.x,
      originY: miniPos.y,
      originWidth: miniWidth,
    };
    setInteraction(mode);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopInteraction);
    window.addEventListener("pointercancel", stopInteraction);
  };

  const queue = playlistData?.videos || [];
  const activeTrack =
    isPlaylist && queue[activeIndex]
      ? queue[activeIndex]
      : isPlaylist && video.initialVideo
        ? video.initialVideo
        : null;

  const getEmbedUrl = () => {
    if (video.provider !== "youtube") return null;
    const originParam =
      typeof window !== "undefined" && window.location.origin
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : "";
    if (isPlaylist) {
      if (activeTrack) {
        return `https://www.youtube.com/embed/${encodeURIComponent(activeTrack.id)}?list=${encodeURIComponent(video.id)}&autoplay=1&rel=0${originParam}`;
      }
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(video.id)}&autoplay=1&rel=0${originParam}`;
    }
    return `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0${originParam}`;
  };

  const embedUrl = getEmbedUrl();
  const displayItem = activeTrack || video;
  const views = formatCount(displayItem.viewCount);
  const published = formatRelativeTime(displayItem.publishedAt);
  const externalUrl = getExternalUrl(video);
  const playlistTitle = playlistData?.playlist?.title || video.title;
  const playlistChannel =
    playlistData?.playlist?.channelName || video.channelName;
  const totalPlaylistCount =
    playlistData?.playlist?.itemCount || queue.length || null;

  const getPipWrapperUrl = useCallback(() => {
    if (video.provider !== "youtube" || typeof window === "undefined") {
      return null;
    }
    const url = new URL("/pip-player.html", window.location.origin);
    if (isPlaylist) {
      url.searchParams.set("list", video.id);
      if (activeTrack?.id) {
        url.searchParams.set("v", activeTrack.id);
      }
    } else {
      url.searchParams.set("v", video.id);
    }
    if (displayItem.title) {
      url.searchParams.set("title", displayItem.title);
    }
    return url.toString();
  }, [video.provider, video.id, isPlaylist, activeTrack?.id, displayItem.title]);

  const closeFloatingWindow = useCallback(() => {
    const win = pipWindowRef.current;
    pipWindowRef.current = null;
    if (win && !win.closed) {
      win.close();
    }
    setIsFloatingWindow(false);
  }, []);

  const openFloatingWindow = useCallback(async () => {
    if (!supportsDocPip || !embedUrl) return;

    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      closeFloatingWindow();
      return;
    }

    const wrapperUrl = getPipWrapperUrl();
    if (!wrapperUrl) return;

    try {
      const pipWin = await window.documentPictureInPicture.requestWindow({
        width: 420,
        height: 236,
      });

      pipWin.document.title = displayItem.title || "StudyFlow Player";
      pipWin.document.documentElement.style.cssText =
        "margin:0;padding:0;background:#000;overflow:hidden;height:100%;width:100%;";
      pipWin.document.body.style.cssText =
        "margin:0;padding:0;background:#000;overflow:hidden;height:100%;width:100%;";

      // Load a real same-origin HTML page inside the PiP window so YouTube
      // always receives a valid HTTP Referer header (fixes Error 153).
      const iframe = pipWin.document.createElement("iframe");
      iframe.title = displayItem.title || "Video player";
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.style.cssText = "border:0;width:100%;height:100%;display:block;";
      pipWin.document.body.appendChild(iframe);
      iframe.src = wrapperUrl;

      pipWin.addEventListener("pagehide", () => {
        pipWindowRef.current = null;
        setIsFloatingWindow(false);
      });

      pipWindowRef.current = pipWin;
      setIsFloatingWindow(true);
    } catch {
      setIsFloatingWindow(false);
      // Fall back to in-app mini player if floating window is blocked
      onToggleMinimize();
    }
  }, [
    supportsDocPip,
    embedUrl,
    getPipWrapperUrl,
    displayItem.title,
    closeFloatingWindow,
    onToggleMinimize,
  ]);

  // Keep floating PiP window synced when switching playlist tracks
  useEffect(() => {
    const win = pipWindowRef.current;
    if (!win || win.closed || video.provider !== "youtube") return;
    win.document.title = displayItem.title || "StudyFlow Player";
    const iframe = win.document.querySelector("iframe");
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        {
          type: "STUDYFLOW_PIP_LOAD",
          v: isPlaylist ? activeTrack?.id || "" : video.id,
          list: isPlaylist ? video.id : "",
          title: displayItem.title || "StudyFlow Player",
        },
        window.location.origin
      );
    }
  }, [video.provider, video.id, isPlaylist, activeTrack?.id, displayItem.title]);

  // Close floating window when VideoPlayer unmounts
  useEffect(() => {
    return () => {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
      }
      pipWindowRef.current = null;
    };
  }, []);

  const handleMiniPlayerClick = async () => {
    // On desktop Chromium (Chrome/Edge/Brave/Arc), pop directly into a real
    // always-on-top floating window visible over other tabs and apps.
    if (supportsDocPip && embedUrl) {
      await openFloatingWindow();
      return;
    }
    // Fallback for Firefox, Safari, and mobile: in-app draggable mini player.
    onToggleMinimize();
  };

  const handleClosePlayer = () => {
    closeFloatingWindow();
    onClose();
  };

  const renderPlaylistPanel = (extraClass = "") => (
    <aside
      className={`glass-panel flex flex-col overflow-hidden rounded-2xl ${extraClass}`}
      aria-label="Playlist videos"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
            <ListVideo className="h-3.5 w-3.5 shrink-0" />
            <span>Playlist Queue</span>
          </div>
          <h2 className="mt-0.5 line-clamp-1 text-sm font-bold text-[var(--text-primary)] sm:text-base">
            {playlistTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {playlistChannel}
            {queue.length > 0 &&
              ` • ${activeIndex + 1} / ${queue.length}${totalPlaylistCount && totalPlaylistCount > queue.length ? ` (of ${totalPlaylistCount})` : ""}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {queue.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev > 0 ? prev - 1 : queue.length - 1
                  )
                }
                aria-label="Previous video in playlist"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev < queue.length - 1 ? prev + 1 : 0
                  )
                }
                aria-label="Next video in playlist"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setIsQueueExpanded((prev) => !prev)}
            aria-label={isQueueExpanded ? "Collapse playlist" : "Expand playlist"}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] lg:hidden"
          >
            {isQueueExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div
        className={`overscroll-contain overflow-y-auto p-2 ${
          isQueueExpanded
            ? "max-h-[300px] sm:max-h-[360px] lg:max-h-[560px]"
            : "hidden lg:block lg:max-h-[560px]"
        }`}
      >
        {playlistLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading playlist videos...</span>
          </div>
        ) : playlistError ? (
          <div className="flex flex-col items-center gap-2.5 px-4 py-6 text-center">
            <p className="text-xs text-[var(--text-secondary)]">
              {playlistError}
            </p>
            <button
              type="button"
              onClick={() => setPlaylistReloadKey((prev) => prev + 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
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
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors ${
                      isActive
                        ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/40"
                        : "hover:bg-[var(--bg-surface-hover)]"
                    }`}
                  >
                    <span className="mt-5 w-5 shrink-0 text-center text-[11px] font-medium text-[var(--text-muted)]">
                      {isActive ? (
                        <Play className="mx-auto h-3 w-3 fill-current text-[var(--accent)]" />
                      ) : (
                        idx + 1
                      )}
                    </span>

                    <div className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-muted)] sm:w-24">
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
                      <p
                        className={`line-clamp-2 text-xs font-semibold leading-snug ${
                          isActive
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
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
  );

  return (
    <section
      className={
        isMinimized
          ? "fixed z-50 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-solid)]/95 shadow-2xl shadow-purple-950/40 backdrop-blur-xl"
          : `mx-auto w-full ${isPlaylist ? "max-w-7xl" : "max-w-5xl"}`
      }
      style={
        isMinimized
          ? {
              left: `${miniPos.x}px`,
              top: `${miniPos.y}px`,
              width: `${miniWidth}px`,
            }
          : undefined
      }
      aria-label={isMinimized ? "Minimized video player" : "Video player"}
    >
      {/* Full Player Toolbar */}
      {!isMinimized && (
        <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
          <button
            type="button"
            onClick={handleClosePlayer}
            className="inline-flex min-w-0 max-w-[55%] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:max-w-none sm:gap-2 sm:px-3.5 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{backLabel}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleMiniPlayerClick}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3.5 sm:text-sm ${
                isFloatingWindow
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              }`}
              title={
                supportsDocPip
                  ? "Open in always-on-top window visible over other tabs and apps"
                  : "Minimize to in-app floating player"
              }
            >
              {isFloatingWindow ? (
                <>
                  <AppWindow className="h-4 w-4 shrink-0" />
                  <span>Bring back</span>
                </>
              ) : (
                <>
                  <PictureInPicture2 className="h-4 w-4 shrink-0" />
                  <span>Mini player</span>
                </>
              )}
            </button>

            {supportsDocPip && !isFloatingWindow && (
              <button
                type="button"
                onClick={onToggleMinimize}
                className="hidden shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:inline-flex sm:text-sm"
                title="Keep mini player inside this tab"
              >
                <span>In tab</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mini Player Drag Header */}
      {isMinimized && (
        <div
          onPointerDown={(event) => startInteraction("drag", event)}
          className="flex h-9 select-none touch-none items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[var(--text-primary)] cursor-grab active:cursor-grabbing"
          title="Drag to move"
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <GripHorizontal className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <span className="truncate text-xs font-medium">
              {displayItem.title}
            </span>
          </div>

          <div
            className="flex shrink-0 items-center gap-1"
            onPointerDown={(event) => event.stopPropagation()}
          >
            {supportsDocPip && embedUrl && (
              <button
                type="button"
                onClick={openFloatingWindow}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--accent)]"
                aria-label="Float over other tabs"
                title="Float over other tabs & apps"
              >
                <AppWindow className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMinimize}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              aria-label="Expand player"
              title="Expand player"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClosePlayer}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              aria-label="Close player"
              title="Close player"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Player Grid — single stable iframe mount prevents reload on minimize/expand */}
      <div
        className={
          !isMinimized && isPlaylist
            ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]"
            : ""
        }
      >
        <div className="min-w-0">
          <div
            className={
              isMinimized
                ? "relative bg-black"
                : "relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black"
            }
          >
            <div className="relative aspect-video w-full">
              {isFloatingWindow ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-[var(--bg-surface-solid)] px-4 text-center">
                  <AppWindow className="h-7 w-7 text-[var(--accent)]" />
                  <p className="text-xs font-medium text-[var(--text-primary)] sm:text-sm">
                    Playing in floating window
                  </p>
                  <button
                    type="button"
                    onClick={closeFloatingWindow}
                    className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Bring back here
                  </button>
                </div>
              ) : embedUrl ? (
                <iframe
                  key={embedUrl}
                  src={embedUrl}
                  title={displayItem.title}
                  className={`absolute inset-0 h-full w-full ${
                    interaction ? "pointer-events-none" : ""
                  }`}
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

              {/* Prevent iframe from swallowing pointer events while dragging or resizing */}
              {interaction && (
                <div className="absolute inset-0 z-20 cursor-grabbing bg-transparent" />
              )}
            </div>
          </div>

          {/* On mobile (< lg), place playlist queue right beneath the video so it's immediately visible */}
          {!isMinimized && isPlaylist && renderPlaylistPanel("mt-4 lg:hidden")}

          {!isMinimized && (
            <div className="glass-panel mt-4 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isPlaylist && (
                    <span className="mb-2 inline-flex items-center gap-1 rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                      <ListVideo className="h-3.5 w-3.5" />
                      <span>Playlist</span>
                    </span>
                  )}
                  <h1 className="break-words text-base font-semibold leading-snug text-[var(--text-primary)] sm:text-xl">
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
                <p className="mt-3 whitespace-pre-line break-words border-t border-[var(--border-subtle)] pt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {displayItem.description}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Desktop Playlist Queue Sidebar (>= lg) */}
        {!isMinimized && isPlaylist && renderPlaylistPanel("hidden lg:flex lg:max-h-[620px]")}
      </div>

      {/* Resize Handles (minimized mode only) */}
      {isMinimized && (
        <>
          <div
            onPointerDown={(event) => startInteraction("resize-tl", event)}
            className="absolute left-0 top-0 z-30 h-4 w-4 touch-none cursor-nwse-resize"
            aria-label="Resize video player from top-left"
            title="Drag to resize"
          />
          <button
            type="button"
            onPointerDown={(event) => startInteraction("resize-br", event)}
            className="absolute bottom-0 right-0 z-30 flex h-5 w-5 touch-none items-end justify-end rounded-tl-md bg-black/55 p-0.5 text-white/90 transition-colors hover:bg-black/80 cursor-nwse-resize"
            aria-label="Resize video player"
            title="Drag corner to resize"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M11 5L5 11" />
              <path d="M11 8.5L8.5 11" />
            </svg>
          </button>
        </>
      )}
    </section>
  );
}
