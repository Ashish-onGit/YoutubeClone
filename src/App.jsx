import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Search,
  SearchX,
  ServerOff,
  UserRound,
} from "lucide-react";
import Header from "./components/Header.jsx";
import SearchBar from "./components/SearchBar.jsx";
import VideoCard from "./components/VideoCard.jsx";
import VideoPlayer from "./components/VideoPlayer.jsx";
import StatePanel from "./components/StatePanel.jsx";
import {
  fetchChannelVideos,
  fetchProviders,
  searchVideos,
} from "./services/api.js";

const DEFAULT_PROVIDERS = [
  {
    id: "youtube",
    name: "YouTube",
    available: true,
    configured: null,
    reason: null,
  },
  {
    id: "bing",
    name: "Bing",
    available: false,
    configured: false,
    reason:
      "Microsoft officially retired the standalone Bing Search APIs (including Bing Video Search API) on August 11, 2025. The replacement service, Grounding with Bing Search in Azure AI Foundry, is designed for LLM grounding rather than returning raw video lists or embeddable video metadata. VideoHub does not scrape Bing pages or use unofficial extraction.",
  },
];

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem("videohub-theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
};

function LoadingGrid() {
  return (
    <div
      className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-label="Loading videos"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div className="aspect-video w-full animate-pulse bg-[var(--bg-muted)]" />
          <div className="space-y-2.5 p-3.5">
            <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-full animate-pulse rounded bg-[var(--bg-muted)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [providers, setProviders] = useState(DEFAULT_PROVIDERS);
  const [selectedProviderId, setSelectedProviderId] = useState("youtube");
  const [searchInput, setSearchInput] = useState("");
  const [searchType, setSearchType] = useState("all");
  const [lastQuery, setLastQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [channelVideos, setChannelVideos] = useState([]);
  const [channelStatus, setChannelStatus] = useState("idle"); // idle | loading | success | error
  const [channelError, setChannelError] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState(null);

  const abortControllerRef = useRef(null);
  const channelAbortRef = useRef(null);
  const inFlightKeyRef = useRef(null);

  const activeProvider = useMemo(
    () =>
      providers.find((provider) => provider.id === selectedProviderId) ||
      providers[0],
    [providers, selectedProviderId]
  );

  // Sync theme class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("videohub-theme", theme);
    } catch {
      // Ignore storage write errors (e.g., restricted browser mode)
    }
  }, [theme]);

  // Fetch live provider availability from backend on mount
  useEffect(() => {
    const controller = new AbortController();

    fetchProviders(controller.signal)
      .then((serverProviders) => {
        if (Array.isArray(serverProviders) && serverProviders.length > 0) {
          setProviders(serverProviders);
        }
      })
      .catch(() => {
        // Keep safe default provider metadata until user searches
      });

    return () => controller.abort();
  }, []);

  // Cancel any active requests when unmounting
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      channelAbortRef.current?.abort();
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const resetChannelView = () => {
    channelAbortRef.current?.abort();
    channelAbortRef.current = null;
    setSelectedChannel(null);
    setChannelVideos([]);
    setChannelStatus("idle");
    setChannelError(null);
  };

  const handleSelectProvider = (providerId) => {
    if (providerId === selectedProviderId) return;

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    inFlightKeyRef.current = null;
    resetChannelView();

    setSelectedProviderId(providerId);
    setResults([]);
    setSelectedVideo(null);
    setLastQuery("");
    setError(null);
    setStatus("idle");
  };

  const handleSearch = async (rawQuery, typeOverride = searchType) => {
    const query = rawQuery.trim();
    if (!query || !activeProvider?.available) return;

    const requestKey = `${activeProvider.id}::${typeOverride}::${query.toLowerCase()}`;
    if (inFlightKeyRef.current === requestKey) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightKeyRef.current = requestKey;

    resetChannelView();
    setSelectedVideo(null);
    setError(null);
    setLastQuery(query);
    setStatus("loading");

    try {
      const data = await searchVideos({
        provider: activeProvider.id,
        query,
        type: typeOverride,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setResults(data.results);
      setStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setResults([]);
      setError({
        message: err.message || "Something went wrong while searching.",
        code: err.code || "SEARCH_FAILED",
      });
      setStatus("error");
    } finally {
      if (inFlightKeyRef.current === requestKey) {
        inFlightKeyRef.current = null;
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleChangeSearchType = (nextType) => {
    if (nextType === searchType) return;
    setSearchType(nextType);

    const activeQuery = lastQuery || searchInput.trim();
    if (activeQuery && activeProvider?.available) {
      handleSearch(activeQuery, nextType);
    }
  };

  const handleOpenChannel = async (channel) => {
    channelAbortRef.current?.abort();
    const controller = new AbortController();
    channelAbortRef.current = controller;

    setSelectedVideo(null);
    setSelectedChannel(channel);
    setChannelVideos([]);
    setChannelError(null);
    setChannelStatus("loading");

    try {
      const data = await fetchChannelVideos({
        provider: channel.provider || activeProvider.id,
        channelId: channel.id,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setChannelVideos(data.results);
      setChannelStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setChannelError({
        message: err.message || "Unable to load videos for this channel.",
        code: err.code || "CHANNEL_LOAD_FAILED",
      });
      setChannelStatus("error");
    } finally {
      if (channelAbortRef.current === controller) {
        channelAbortRef.current = null;
      }
    }
  };

  const handleSelectItem = (item) => {
    if (item.type === "channel") {
      handleOpenChannel(item);
    } else {
      setSelectedVideo(item);
    }
  };

  const handleLogoClick = () => {
    if (selectedVideo) {
      setSelectedVideo(null);
    } else if (selectedChannel) {
      resetChannelView();
    }
  };

  const handleBackFromPlayer = () => {
    setSelectedVideo(null);
  };

  const renderChannelView = () => {
    const channelUrl =
      selectedChannel.provider === "youtube"
        ? `https://www.youtube.com/channel/${encodeURIComponent(selectedChannel.id)}`
        : null;

    return (
      <section className="mx-auto w-full">
        <button
          type="button"
          onClick={resetChannelView}
          className="mb-4 inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to results</span>
        </button>

        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {selectedChannel.thumbnail ? (
              <img
                src={selectedChannel.thumbnail}
                alt={selectedChannel.title}
                className="h-16 w-16 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-muted)]">
                <UserRound className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-[var(--text-primary)] sm:text-xl">
                {selectedChannel.title}
              </h1>
              {selectedChannel.description && (
                <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                  {selectedChannel.description}
                </p>
              )}
            </div>
          </div>

          {channelUrl && (
            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
            >
              <span>Open on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {channelStatus === "loading" && <LoadingGrid />}

        {channelStatus === "error" && channelError && (
          <StatePanel
            icon={AlertCircle}
            tone="error"
            title="Unable to load channel videos"
            description={channelError.message}
            actionLabel="Try again"
            onAction={() => handleOpenChannel(selectedChannel)}
          />
        )}

        {channelStatus === "success" && channelVideos.length === 0 && (
          <StatePanel
            icon={SearchX}
            title="No embeddable videos found"
            description={`No recent embeddable videos were returned for ${selectedChannel.title}.`}
          />
        )}

        {channelStatus === "success" && channelVideos.length > 0 && (
          <>
            <p className="mb-4 text-sm text-[var(--text-secondary)]">
              Latest videos from{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {selectedChannel.title}
              </span>
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {channelVideos.map((video) => (
                <VideoCard
                  key={`${video.provider}-video-${video.id}`}
                  video={video}
                  onSelect={setSelectedVideo}
                />
              ))}
            </div>
          </>
        )}
      </section>
    );
  };

  const renderContent = () => {
    if (selectedVideo) {
      return (
        <VideoPlayer
          video={selectedVideo}
          onBack={handleBackFromPlayer}
          backLabel={
            selectedChannel
              ? `Back to ${selectedChannel.title}`
              : "Back to results"
          }
        />
      );
    }

    if (selectedChannel) {
      return renderChannelView();
    }

    if (!activeProvider?.available) {
      return (
        <StatePanel
          icon={ServerOff}
          tone="warning"
          title={`${activeProvider?.name || "Selected provider"} is unavailable`}
          description={
            activeProvider?.reason ||
            "No officially supported video search API is currently available for this provider."
          }
          actionLabel="Switch to YouTube"
          onAction={() => handleSelectProvider("youtube")}
        />
      );
    }

    if (status === "loading") {
      return <LoadingGrid />;
    }

    if (status === "error" && error) {
      const isConfigError =
        error.code === "MISSING_API_KEY" || error.code === "INVALID_API_KEY";

      return (
        <StatePanel
          icon={AlertCircle}
          tone={isConfigError ? "warning" : "error"}
          title={
            isConfigError
              ? "API configuration required"
              : "Unable to complete search"
          }
          description={error.message}
          actionLabel={!isConfigError && lastQuery ? "Try again" : undefined}
          onAction={
            !isConfigError && lastQuery
              ? () => handleSearch(lastQuery)
              : undefined
          }
        />
      );
    }

    if (status === "success" && results.length === 0) {
      return (
        <StatePanel
          icon={SearchX}
          title="No results found"
          description={`No matching ${activeProvider.name} results were found for "${lastQuery}". Try different keywords or switch the filter above.`}
        />
      );
    }

    if (status === "success" && results.length > 0) {
      return (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-2 text-sm text-[var(--text-secondary)]">
            <p>
              Showing{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {results.length}
              </span>{" "}
              {results.length === 1 ? "result" : "results"} for{" "}
              <span className="font-medium text-[var(--text-primary)]">
                &ldquo;{lastQuery}&rdquo;
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((item) => (
              <VideoCard
                key={`${item.provider}-${item.type || "video"}-${item.id}`}
                video={item}
                onSelect={handleSelectItem}
              />
            ))}
          </div>
        </section>
      );
    }

    return (
      <StatePanel
        icon={Search}
        title="Search videos, playlists, and channels"
        description={`Enter a keyword above to search ${activeProvider.name} and play videos or playlists directly inside VideoHub.`}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors">
      <Header
        providers={providers}
        selectedProvider={selectedProviderId}
        onSelectProvider={handleSelectProvider}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogoClick={handleLogoClick}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {!selectedVideo && !selectedChannel && (
          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={handleSearch}
            isLoading={status === "loading"}
            provider={activeProvider}
            searchType={searchType}
            onChangeSearchType={handleChangeSearchType}
          />
        )}

        {renderContent()}
      </main>
    </div>
  );
}
