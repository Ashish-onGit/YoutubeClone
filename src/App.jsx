import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, SearchX, ServerOff } from "lucide-react";
import Header from "./components/Header.jsx";
import SearchBar from "./components/SearchBar.jsx";
import VideoCard from "./components/VideoCard.jsx";
import VideoPlayer from "./components/VideoPlayer.jsx";
import ChannelView from "./components/ChannelView.jsx";
import LearningDashboard from "./components/LearningDashboard.jsx";
import LoadMoreButton from "./components/LoadMoreButton.jsx";
import SharedVideosView from "./components/SharedVideosView.jsx";
import StatePanel from "./components/StatePanel.jsx";
import {
  fetchChannelDetails,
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
      "Microsoft officially retired the standalone Bing Search APIs (including Bing Video Search API) on August 11, 2025. The replacement service, Grounding with Bing Search in Azure AI Foundry, is designed for LLM grounding rather than returning raw video lists or embeddable video metadata. StudyFlow does not scrape Bing pages or use unofficial extraction.",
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
  const [activeView, setActiveView] = useState("home"); // home | shared
  const [pendingSharedUrl, setPendingSharedUrl] = useState("");
  const [pendingShareError, setPendingShareError] = useState(false);
  const [providers, setProviders] = useState(DEFAULT_PROVIDERS);
  const [selectedProviderId, setSelectedProviderId] = useState("youtube");
  const [searchInput, setSearchInput] = useState("");
  const [searchType, setSearchType] = useState("all");
  const [lastQuery, setLastQuery] = useState("");
  const [results, setResults] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isPlayerMinimized, setIsPlayerMinimized] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [channelDetails, setChannelDetails] = useState(null);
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

  // Handle incoming PWA Share Target redirect (/?view=shared&sharedUrl=...)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get("view");
      const sharedUrlParam = params.get("sharedUrl");
      const shareErrorParam = params.get("shareError");

      if (viewParam === "shared" || sharedUrlParam || shareErrorParam) {
        setActiveView("shared");
        if (sharedUrlParam) {
          setPendingSharedUrl(sharedUrlParam);
        }
        if (shareErrorParam) {
          setPendingShareError(true);
        }
        // Clean URL without losing state
        window.history.replaceState({}, document.title, "/");
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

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
    setChannelDetails(null);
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
    setNextPageToken(null);
    setIsLoadingMore(false);
    setLoadMoreError(null);
    setSelectedVideo(null);
    setIsPlayerMinimized(false);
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
    setError(null);
    setNextPageToken(null);
    setIsLoadingMore(false);
    setLoadMoreError(null);
    setLastQuery(query);
    setStatus("loading");
    if (selectedVideo && !isPlayerMinimized) {
      setIsPlayerMinimized(true);
    }

    try {
      const data = await searchVideos({
        provider: activeProvider.id,
        query,
        type: typeOverride,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setResults(data.results);
      setNextPageToken(data.nextPageToken || null);
      setStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setResults([]);
      setNextPageToken(null);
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

  const handleLoadMore = async () => {
    if (!nextPageToken || isLoadingMore || !lastQuery || !activeProvider?.available) {
      return;
    }

    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const data = await searchVideos({
        provider: activeProvider.id,
        query: lastQuery,
        type: searchType,
        pageToken: nextPageToken,
      });

      setResults((prev) => {
        const seen = new Set(
          prev.map((item) => `${item.provider}-${item.type || "video"}-${item.id}`)
        );
        const next = [...prev];
        for (const item of data.results) {
          const key = `${item.provider}-${item.type || "video"}-${item.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            next.push(item);
          }
        }
        return next;
      });
      setNextPageToken(data.nextPageToken || null);
    } catch (err) {
      setLoadMoreError(err.message || "Failed to load more results.");
    } finally {
      setIsLoadingMore(false);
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

    if (selectedVideo && !isPlayerMinimized) {
      setIsPlayerMinimized(true);
    }
    setSelectedChannel(channel);
    setChannelDetails(null);
    setChannelError(null);
    setChannelStatus("loading");

    try {
      const data = await fetchChannelDetails({
        provider: channel.provider || activeProvider.id,
        channelId: channel.id,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setChannelDetails(data);
      setChannelStatus("success");
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;

      setChannelError({
        message: err.message || "Unable to load channel details.",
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

  const handleClosePlayer = () => {
    setSelectedVideo(null);
    setIsPlayerMinimized(false);
  };

  const handleLogoClick = () => {
    if (selectedVideo && !isPlayerMinimized) {
      setIsPlayerMinimized(true);
    }
    if (activeView === "shared") {
      setActiveView("home");
    } else if (selectedChannel) {
      resetChannelView();
    }
  };

  const handleSelectView = (nextView) => {
    if (selectedVideo && !isPlayerMinimized) {
      setIsPlayerMinimized(true);
    }
    setActiveView(nextView);
  };

  const handleClearPendingShare = () => {
    setPendingSharedUrl("");
    setPendingShareError(false);
  };

  const handleOpenSharedVideo = (video) => {
    setSelectedVideo(video);
    setIsPlayerMinimized(false);
  };

  const handlePickTopic = (topicQuery, topicType = "all") => {
    setSearchInput(topicQuery);
    setSearchType(topicType);
    handleSearch(topicQuery, topicType);
  };

  const renderBrowseContent = () => {
    if (selectedChannel) {
      return (
        <ChannelView
          channel={selectedChannel}
          details={channelDetails}
          status={channelStatus}
          error={channelError}
          onBack={resetChannelView}
          onRetry={() => handleOpenChannel(selectedChannel)}
          onSelectVideo={setSelectedVideo}
          onSelectPlaylist={setSelectedVideo}
        />
      );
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

          {nextPageToken && (
            <LoadMoreButton
              label="Load more"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              error={loadMoreError}
            />
          )}
        </section>
      );
    }

    return <LearningDashboard onPickTopic={handlePickTopic} />;
  };

  const isFullPlayer = Boolean(selectedVideo) && !isPlayerMinimized;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors">
      <Header
        providers={providers}
        selectedProvider={selectedProviderId}
        onSelectProvider={handleSelectProvider}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogoClick={handleLogoClick}
        activeView={activeView}
        onSelectView={handleSelectView}
      />

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
        {/* Keep browse state alive (hidden while full player is open) */}
        <div className={isFullPlayer ? "hidden" : ""}>
          {activeView === "shared" ? (
            <SharedVideosView
              onBack={() => setActiveView("home")}
              onOpenVideo={handleOpenSharedVideo}
              pendingSharedUrl={pendingSharedUrl}
              pendingShareError={pendingShareError}
              onClearPendingShare={handleClearPendingShare}
            />
          ) : (
            <>
              {!selectedChannel && (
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

              {renderBrowseContent()}
            </>
          )}
        </div>

        {/* Single persistent VideoPlayer so minimize/expand never reloads iframe */}
        {selectedVideo && (
          <VideoPlayer
            video={selectedVideo}
            isMinimized={isPlayerMinimized}
            onToggleMinimize={() => setIsPlayerMinimized((prev) => !prev)}
            onClose={handleClosePlayer}
            backLabel={
              activeView === "shared"
                ? "Back to Shared Videos"
                : selectedChannel
                  ? `Back to ${selectedChannel.title}`
                  : "Back to results"
            }
          />
        )}
      </main>
    </div>
  );
}
