import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Search, SearchX, ServerOff } from "lucide-react";
import Header from "./components/Header.jsx";
import SearchBar from "./components/SearchBar.jsx";
import VideoCard from "./components/VideoCard.jsx";
import VideoPlayer from "./components/VideoPlayer.jsx";
import StatePanel from "./components/StatePanel.jsx";
import { fetchProviders, searchVideos } from "./services/api.js";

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
  const [lastQuery, setLastQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState(null);

  const abortControllerRef = useRef(null);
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

  // Cancel any active search request when unmounting
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleSelectProvider = (providerId) => {
    if (providerId === selectedProviderId) return;

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    inFlightKeyRef.current = null;

    setSelectedProviderId(providerId);
    setResults([]);
    setSelectedVideo(null);
    setLastQuery("");
    setError(null);
    setStatus("idle");
  };

  const handleSearch = async (rawQuery) => {
    const query = rawQuery.trim();
    if (!query || !activeProvider?.available) return;

    const requestKey = `${activeProvider.id}::${query.toLowerCase()}`;
    if (inFlightKeyRef.current === requestKey) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightKeyRef.current = requestKey;

    setSelectedVideo(null);
    setError(null);
    setLastQuery(query);
    setStatus("loading");

    try {
      const data = await searchVideos({
        provider: activeProvider.id,
        query,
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

  const handleLogoClick = () => {
    if (selectedVideo) {
      setSelectedVideo(null);
    }
  };

  const handleBackToResults = () => {
    setSelectedVideo(null);
  };

  const renderContent = () => {
    if (selectedVideo) {
      return (
        <VideoPlayer video={selectedVideo} onBack={handleBackToResults} />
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
          title="No videos found"
          description={`No matching ${activeProvider.name} videos were found for "${lastQuery}". Try different keywords.`}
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
            {results.map((video) => (
              <VideoCard
                key={`${video.provider}-${video.id}`}
                video={video}
                onSelect={setSelectedVideo}
              />
            ))}
          </div>
        </section>
      );
    }

    return (
      <StatePanel
        icon={Search}
        title="Search for videos"
        description={`Enter a keyword above to search ${activeProvider.name} videos and play them directly inside VideoHub.`}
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
        {!selectedVideo && (
          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={handleSearch}
            isLoading={status === "loading"}
            provider={activeProvider}
          />
        )}

        {renderContent()}
      </main>
    </div>
  );
}
