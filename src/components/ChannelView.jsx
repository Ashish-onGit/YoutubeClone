import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ListVideo,
  Play,
  Search,
  SearchX,
  UserRound,
  X,
} from "lucide-react";
import StatePanel from "./StatePanel.jsx";
import LoadMoreButton from "./LoadMoreButton.jsx";
import {
  fetchMoreChannelPlaylists,
  fetchMoreChannelVideos,
  searchChannelVideos,
} from "../services/api.js";
import { formatCount, formatRelativeTime } from "../utils/format.js";

const mergeUniqueById = (existing, incoming) => {
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
};

function ShelfVideoCard({ video, onSelect }) {
  const views = formatCount(video.viewCount);
  const age = formatRelativeTime(video.publishedAt);

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group flex w-56 shrink-0 flex-col text-left focus:outline-none sm:w-64"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--bg-muted)] ring-1 ring-transparent transition-all duration-200 group-hover:ring-[var(--border-strong)]">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <Play className="h-7 w-7" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/20">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white opacity-0 transition-all duration-200 group-hover:scale-105 group-hover:opacity-100">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </div>
        {video.duration && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
            {video.duration}
          </span>
        )}
      </div>

      <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
        {video.title}
      </h3>
      {(views || age) && (
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {[views ? `${views} views` : null, age].filter(Boolean).join(" • ")}
        </p>
      )}
    </button>
  );
}

function PlaylistShelf({ shelf, onSelectVideo, onPlayPlaylist }) {
  const rowRef = useRef(null);
  const { playlist, videos } = shelf;

  const scrollByAmount = (direction) => {
    if (!rowRef.current) return;
    rowRef.current.scrollBy({
      left: direction * Math.max(rowRef.current.clientWidth * 0.75, 280),
      behavior: "smooth",
    });
  };

  return (
    <section className="border-b border-[var(--border-subtle)] pb-6">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPlayPlaylist(playlist)}
              className="text-left text-lg font-bold tracking-tight text-[var(--text-primary)] transition-opacity hover:opacity-80"
            >
              {playlist.title}
            </button>
            <button
              type="button"
              onClick={() => onPlayPlaylist(playlist)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play all</span>
            </button>
          </div>
          {playlist.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {playlist.description}
            </p>
          )}
        </div>
      </div>

      <div className="group/shelf relative">
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label={`Scroll ${playlist.title} left`}
          className="absolute -left-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md transition-opacity hover:bg-[var(--bg-surface-hover)] group-hover/shelf:flex sm:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={rowRef}
          className="no-scrollbar flex gap-4 overflow-x-auto pb-1 scroll-smooth"
        >
          {videos.map((video) => (
            <ShelfVideoCard
              key={`${playlist.id}-${video.id}`}
              video={video}
              onSelect={(selected) =>
                onPlayPlaylist({
                  ...playlist,
                  type: "playlist",
                  initialVideoId: selected.id,
                  initialVideo: selected,
                })
              }
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label={`Scroll ${playlist.title} right`}
          className="absolute -right-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md transition-opacity hover:bg-[var(--bg-surface-hover)] group-hover/shelf:flex sm:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}

function ChannelVideoGridCard({ video, onSelect }) {
  const views = formatCount(video.viewCount);
  const age = formatRelativeTime(video.publishedAt);

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group flex flex-col text-left focus:outline-none"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--bg-muted)] ring-1 ring-transparent transition-all duration-200 group-hover:ring-[var(--border-strong)]">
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
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/20">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-white opacity-0 transition-all duration-200 group-hover:scale-105 group-hover:opacity-100">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
        {video.duration && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
            {video.duration}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
        {video.title}
      </h3>
      {(views || age) && (
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {[views ? `${views} views` : null, age].filter(Boolean).join(" • ")}
        </p>
      )}
    </button>
  );
}

function ChannelPlaylistCard({ playlist, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(playlist)}
      className="group flex flex-col text-left focus:outline-none"
    >
      {/* Stacked deck accent matching YouTube playlists */}
      <div className="mx-2 h-1.5 rounded-t-md bg-[var(--border-strong)]/70" />
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--bg-muted)]">
        {playlist.thumbnail ? (
          <img
            src={playlist.thumbnail}
            alt={playlist.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <ListVideo className="h-8 w-8" />
          </div>
        )}
        <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
          <ListVideo className="h-3.5 w-3.5" />
          <span>
            {playlist.itemCount != null
              ? `${playlist.itemCount} ${playlist.itemCount === 1 ? "video" : "videos"}`
              : "Playlist"}
          </span>
        </span>
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
        {playlist.title}
      </h3>
      <p className="mt-1 text-xs font-medium text-[var(--text-secondary)] transition-colors group-hover:text-[var(--text-primary)]">
        View full playlist
      </p>
    </button>
  );
}

function ChannelSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-36 w-full animate-pulse rounded-2xl bg-[var(--bg-muted)] sm:h-48" />
      <div className="flex items-center gap-5">
        <div className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-[var(--bg-muted)] sm:h-36 sm:w-36" />
        <div className="flex-1 space-y-3">
          <div className="h-7 w-64 animate-pulse rounded bg-[var(--bg-muted)]" />
          <div className="h-4 w-48 animate-pulse rounded bg-[var(--bg-muted)]" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[var(--bg-muted)]" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-video w-full animate-pulse rounded-xl bg-[var(--bg-muted)]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-muted)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ChannelView({
  channel,
  details,
  status,
  error,
  onBack,
  onRetry,
  onSelectVideo,
  onSelectPlaylist,
}) {
  const [activeTab, setActiveTab] = useState("home");
  const [expandedBio, setExpandedBio] = useState(false);

  // In-channel search state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [channelQuery, setChannelQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchNextPageToken, setSearchNextPageToken] = useState(null);
  const [searchLoadingMore, setSearchLoadingMore] = useState(false);
  const [searchLoadMoreError, setSearchLoadMoreError] = useState(null);
  const [searchStatus, setSearchStatus] = useState("idle"); // idle | loading | success | error
  const [searchError, setSearchError] = useState(null);

  // Pagination state for channel videos & playlists
  const [videos, setVideos] = useState([]);
  const [videosNextPageToken, setVideosNextPageToken] = useState(null);
  const [videosLoadingMore, setVideosLoadingMore] = useState(false);
  const [videosLoadMoreError, setVideosLoadMoreError] = useState(null);

  const [playlists, setPlaylists] = useState([]);
  const [playlistsNextPageToken, setPlaylistsNextPageToken] = useState(null);
  const [playlistsLoadingMore, setPlaylistsLoadingMore] = useState(false);
  const [playlistsLoadMoreError, setPlaylistsLoadMoreError] = useState(null);

  const searchInputRef = useRef(null);
  const searchAbortRef = useRef(null);
  const loadMoreAbortRef = useRef(null);

  const info = details?.channel || channel;

  // Sync paginated lists when channel details arrive
  useEffect(() => {
    setVideos(details?.videos || []);
    setVideosNextPageToken(details?.videosNextPageToken || null);
    setVideosLoadingMore(false);
    setVideosLoadMoreError(null);

    setPlaylists(details?.playlists || []);
    setPlaylistsNextPageToken(details?.playlistsNextPageToken || null);
    setPlaylistsLoadingMore(false);
    setPlaylistsLoadMoreError(null);
  }, [details]);

  // Reset in-channel search when switching to a different channel
  useEffect(() => {
    searchAbortRef.current?.abort();
    loadMoreAbortRef.current?.abort();
    setActiveTab("home");
    setExpandedBio(false);
    setIsSearchOpen(false);
    setChannelQuery("");
    setSubmittedQuery("");
    setSearchResults([]);
    setSearchNextPageToken(null);
    setSearchLoadingMore(false);
    setSearchLoadMoreError(null);
    setSearchStatus("idle");
    setSearchError(null);
  }, [channel.id]);

  // Cancel in-flight requests on unmount
  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
      loadMoreAbortRef.current?.abort();
    };
  }, []);

  // Auto-focus inline search input when opened
  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const runChannelSearch = async (rawQuery) => {
    const query = rawQuery.trim();
    if (!query) return;

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSubmittedQuery(query);
    setActiveTab("search");
    setSearchError(null);
    setSearchNextPageToken(null);
    setSearchLoadingMore(false);
    setSearchLoadMoreError(null);
    setSearchStatus("loading");

    try {
      const data = await searchChannelVideos({
        provider: info.provider || "youtube",
        channelId: info.id,
        query,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setSearchResults(data.results);
      setSearchNextPageToken(data.nextPageToken || null);
      setSearchStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setSearchResults([]);
      setSearchNextPageToken(null);
      setSearchError(err.message || "Unable to search this channel.");
      setSearchStatus("error");
    } finally {
      if (searchAbortRef.current === controller) {
        searchAbortRef.current = null;
      }
    }
  };

  const handleLoadMoreSearchResults = async () => {
    if (!searchNextPageToken || searchLoadingMore || !submittedQuery) return;
    setSearchLoadingMore(true);
    setSearchLoadMoreError(null);

    try {
      const data = await searchChannelVideos({
        provider: info.provider || "youtube",
        channelId: info.id,
        query: submittedQuery,
        pageToken: searchNextPageToken,
      });
      setSearchResults((prev) => mergeUniqueById(prev, data.results));
      setSearchNextPageToken(data.nextPageToken || null);
    } catch (err) {
      setSearchLoadMoreError(err.message || "Failed to load more videos.");
    } finally {
      setSearchLoadingMore(false);
    }
  };

  const handleLoadMoreVideos = async () => {
    if (
      !videosNextPageToken ||
      !details?.uploadsPlaylistId ||
      videosLoadingMore
    ) {
      return;
    }

    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;

    setVideosLoadingMore(true);
    setVideosLoadMoreError(null);

    try {
      const data = await fetchMoreChannelVideos({
        provider: info.provider || "youtube",
        uploadsPlaylistId: details.uploadsPlaylistId,
        pageToken: videosNextPageToken,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setVideos((prev) => mergeUniqueById(prev, data.results));
      setVideosNextPageToken(data.nextPageToken || null);
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;
      setVideosLoadMoreError(err.message || "Failed to load more videos.");
    } finally {
      if (loadMoreAbortRef.current === controller) {
        loadMoreAbortRef.current = null;
      }
      setVideosLoadingMore(false);
    }
  };

  const handleLoadMorePlaylists = async () => {
    if (!playlistsNextPageToken || playlistsLoadingMore) return;

    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;

    setPlaylistsLoadingMore(true);
    setPlaylistsLoadMoreError(null);

    try {
      const data = await fetchMoreChannelPlaylists({
        provider: info.provider || "youtube",
        channelId: info.id,
        pageToken: playlistsNextPageToken,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setPlaylists((prev) => mergeUniqueById(prev, data.results));
      setPlaylistsNextPageToken(data.nextPageToken || null);
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;
      setPlaylistsLoadMoreError(err.message || "Failed to load more playlists.");
    } finally {
      if (loadMoreAbortRef.current === controller) {
        loadMoreAbortRef.current = null;
      }
      setPlaylistsLoadingMore(false);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    runChannelSearch(channelQuery);
  };

  const handleClearSearch = () => {
    searchAbortRef.current?.abort();
    setChannelQuery("");
    setSubmittedQuery("");
    setSearchResults([]);
    setSearchNextPageToken(null);
    setSearchLoadingMore(false);
    setSearchLoadMoreError(null);
    setSearchStatus("idle");
    setSearchError(null);
    setIsSearchOpen(false);
    if (activeTab === "search") {
      setActiveTab("home");
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      if (channelQuery) {
        setChannelQuery("");
      } else {
        handleClearSearch();
      }
    }
  };

  const shelves = details?.shelves || [];

  const subscriberLabel = formatCount(info.subscriberCount);
  const videoCountLabel = formatCount(info.videoCount);
  const channelUrl =
    info.provider === "youtube"
      ? `https://www.youtube.com/channel/${encodeURIComponent(info.id)}`
      : null;

  const tabs = [
    { id: "home", label: "Home" },
    { id: "videos", label: "Videos" },
    { id: "playlists", label: "Playlists" },
  ];

  const metaParts = [
    info.handle || null,
    subscriberLabel ? `${subscriberLabel} subscribers` : null,
    videoCountLabel ? `${videoCountLabel} videos` : null,
  ].filter(Boolean);

  return (
    <section className="mx-auto w-full">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to results</span>
      </button>

      {status === "loading" && !details ? (
        <ChannelSkeleton />
      ) : status === "error" && !details ? (
        <StatePanel
          icon={AlertCircle}
          tone="error"
          title="Unable to load channel"
          description={error?.message || "Something went wrong loading this channel."}
          actionLabel="Try again"
          onAction={onRetry}
        />
      ) : (
        <>
          {/* Channel Banner */}
          {info.bannerUrl && (
            <div className="mb-5 w-full overflow-hidden rounded-2xl bg-[var(--bg-muted)]">
              <img
                src={info.bannerUrl}
                alt={`${info.title} banner`}
                className="aspect-[3.8/1] max-h-52 min-h-[92px] w-full object-cover sm:aspect-[6.2/1] sm:min-h-[110px]"
              />
            </div>
          )}

          {/* Channel Identity Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            {info.thumbnail ? (
              <img
                src={info.thumbnail}
                alt={info.title}
                className="h-20 w-20 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover sm:h-32 sm:w-32 md:h-36 md:w-36"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-muted)] sm:h-32 sm:w-32 md:h-36 md:w-36">
                <UserRound className="h-10 w-10 sm:h-12 sm:w-12" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h1 className="break-words text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl md:text-4xl">
                {info.title}
              </h1>

              {metaParts.length > 0 && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                  {metaParts.map((part, index) => (
                    <span key={part} className="inline-flex items-center gap-1.5">
                      {index > 0 && <span aria-hidden="true">•</span>}
                      <span>{part}</span>
                    </span>
                  ))}
                </p>
              )}

              {info.description && (
                <div className="mt-2 max-w-2xl break-words text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  <p className={expandedBio ? "whitespace-pre-line" : "line-clamp-1"}>
                    {info.description}
                  </p>
                  {info.description.length > 85 && (
                    <button
                      type="button"
                      onClick={() => setExpandedBio((prev) => !prev)}
                      className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] hover:underline"
                    >
                      {expandedBio ? "Show less" : "...more"}
                    </button>
                  )}
                </div>
              )}

              {channelUrl && (
                <div className="mt-3.5">
                  <a
                    href={channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-page)] transition-opacity hover:opacity-90"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* YouTube-style Underline Tabs + In-Channel Search */}
          <div
            className="no-scrollbar mt-6 flex items-center gap-6 overflow-x-auto border-b border-[var(--border-subtle)]"
            role="tablist"
            aria-label="Channel sections"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 pb-3 text-sm font-semibold transition-colors focus:outline-none ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)]" />
                  )}
                </button>
              );
            })}

            {/* Inline Channel Search (matches YouTube tab bar) */}
            <div className="relative flex shrink-0 items-center pb-2">
              {isSearchOpen ? (
                <form
                  onSubmit={handleSearchSubmit}
                  className={`flex items-center gap-1.5 border-b pb-1 transition-colors ${
                    activeTab === "search"
                      ? "border-[var(--text-primary)]"
                      : "border-[var(--border-strong)] focus-within:border-[var(--text-primary)]"
                  }`}
                >
                  <button
                    type="submit"
                    aria-label="Run in-channel search"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={channelQuery}
                    onChange={(event) => setChannelQuery(event.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search"
                    aria-label={`Search videos in ${info.title}`}
                    className="w-32 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none sm:w-52"
                  />
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Close channel search"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(true)}
                  aria-label={`Search in ${info.title}`}
                  title={`Search in ${info.title}`}
                  className="mb-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === "home" && (
              <div className="space-y-7">
                {shelves.map((shelf) => (
                  <PlaylistShelf
                    key={shelf.playlist.id}
                    shelf={shelf}
                    onSelectVideo={onSelectVideo}
                    onPlayPlaylist={onSelectPlaylist}
                  />
                ))}

                {videos.length > 0 && (
                  <section>
                    <h2 className="mb-4 text-lg font-bold tracking-tight text-[var(--text-primary)]">
                      Latest videos
                    </h2>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {videos.map((video) => (
                        <ChannelVideoGridCard
                          key={video.id}
                          video={video}
                          onSelect={onSelectVideo}
                        />
                      ))}
                    </div>
                    {videosNextPageToken && (
                      <LoadMoreButton
                        label="Load more videos"
                        onClick={handleLoadMoreVideos}
                        isLoading={videosLoadingMore}
                        error={videosLoadMoreError}
                      />
                    )}
                  </section>
                )}

                {shelves.length === 0 && videos.length === 0 && (
                  <StatePanel
                    icon={SearchX}
                    title="No videos available"
                    description={`No public videos were returned for ${info.title}.`}
                  />
                )}
              </div>
            )}

            {activeTab === "videos" && (
              videos.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {videos.map((video) => (
                      <ChannelVideoGridCard
                        key={video.id}
                        video={video}
                        onSelect={onSelectVideo}
                      />
                    ))}
                  </div>
                  {videosNextPageToken && (
                    <LoadMoreButton
                      label="Load more videos"
                      onClick={handleLoadMoreVideos}
                      isLoading={videosLoadingMore}
                      error={videosLoadMoreError}
                    />
                  )}
                </>
              ) : (
                <StatePanel
                  icon={SearchX}
                  title="No videos found"
                  description={`No public videos were returned for ${info.title}.`}
                />
              )
            )}

            {activeTab === "playlists" && (
              playlists.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {playlists.map((playlist) => (
                      <ChannelPlaylistCard
                        key={playlist.id}
                        playlist={playlist}
                        onSelect={onSelectPlaylist}
                      />
                    ))}
                  </div>
                  {playlistsNextPageToken && (
                    <LoadMoreButton
                      label="Load more playlists"
                      onClick={handleLoadMorePlaylists}
                      isLoading={playlistsLoadingMore}
                      error={playlistsLoadMoreError}
                    />
                  )}
                </>
              ) : (
                <StatePanel
                  icon={ListVideo}
                  title="No playlists found"
                  description={`${info.title} does not have any public playlists listed.`}
                />
              )
            )}

            {activeTab === "search" && (
              searchStatus === "loading" ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="aspect-video w-full animate-pulse rounded-xl bg-[var(--bg-muted)]" />
                      <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-muted)]" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-muted)]" />
                    </div>
                  ))}
                </div>
              ) : searchStatus === "error" ? (
                <StatePanel
                  icon={AlertCircle}
                  tone="error"
                  title="Unable to search channel"
                  description={searchError}
                  actionLabel="Try again"
                  onAction={() => runChannelSearch(submittedQuery)}
                />
              ) : searchResults.length === 0 ? (
                <StatePanel
                  icon={SearchX}
                  title="No matching videos"
                  description={`No videos in ${info.title} matched "${submittedQuery}".`}
                  actionLabel="Clear search"
                  onAction={handleClearSearch}
                />
              ) : (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-secondary)]">
                    <p>
                      Showing{" "}
                      <span className="font-medium text-[var(--text-primary)]">
                        {searchResults.length}
                      </span>{" "}
                      {searchResults.length === 1 ? "video" : "videos"} in{" "}
                      <span className="font-medium text-[var(--text-primary)]">
                        {info.title}
                      </span>{" "}
                      for{" "}
                      <span className="font-medium text-[var(--text-primary)]">
                        &ldquo;{submittedQuery}&rdquo;
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {searchResults.map((video) => (
                      <ChannelVideoGridCard
                        key={video.id}
                        video={video}
                        onSelect={onSelectVideo}
                      />
                    ))}
                  </div>
                  {searchNextPageToken && (
                    <LoadMoreButton
                      label="Load more results"
                      onClick={handleLoadMoreSearchResults}
                      isLoading={searchLoadingMore}
                      error={searchLoadMoreError}
                    />
                  )}
                </div>
              )
            )}
          </div>
        </>
      )}
    </section>
  );
}
