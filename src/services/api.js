const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, code = "UNKNOWN_ERROR" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function fetchProviders(signal) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/providers`, { signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to connect to the StudyFlow backend. Make sure the server is running.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to load search providers.", {
      status: response.status,
      code: data?.code || "PROVIDERS_LOAD_ERROR",
    });
  }

  return data.providers;
}

export async function fetchSuggestions({ provider, query, signal }) {
  const params = new URLSearchParams({
    provider,
    q: query,
  });

  try {
    const response = await fetch(`${API_BASE_URL}/suggestions?${params.toString()}`, {
      signal,
    });
    if (!response.ok) return [];
    const data = await response.json().catch(() => null);
    return Array.isArray(data?.suggestions) ? data.suggestions : [];
  } catch (error) {
    if (error.name === "AbortError") throw error;
    return [];
  }
}

export async function searchVideos({
  provider,
  query,
  type = "all",
  pageToken = "",
  signal,
}) {
  const params = new URLSearchParams({
    provider,
    q: query,
    type,
  });
  if (pageToken) {
    params.set("pageToken", pageToken);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/search?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the StudyFlow server. Check that the backend is running and VITE_API_BASE_URL is configured correctly.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new ApiError(
      data?.error || "Search failed. Please try again.",
      {
        status: response.status,
        code: data?.code || "SEARCH_FAILED",
      }
    );
  }

  return {
    provider: data.provider,
    results: Array.isArray(data.results) ? data.results : [],
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchChannelDetails({ provider, channelId, signal }) {
  const params = new URLSearchParams({
    provider,
    id: channelId,
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/channel?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the StudyFlow server to load channel details.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new ApiError(
      data?.error || "Failed to load channel details.",
      {
        status: response.status,
        code: data?.code || "CHANNEL_LOAD_FAILED",
      }
    );
  }

  return {
    provider: data.provider,
    channel: data.channel || null,
    uploadsPlaylistId: data.uploadsPlaylistId || null,
    videos: Array.isArray(data.videos)
      ? data.videos
      : Array.isArray(data.results)
        ? data.results
        : [],
    videosNextPageToken: data.videosNextPageToken || null,
    playlists: Array.isArray(data.playlists) ? data.playlists : [],
    playlistsNextPageToken: data.playlistsNextPageToken || null,
    shelves: Array.isArray(data.shelves) ? data.shelves : [],
  };
}

export async function fetchMoreChannelVideos({
  provider,
  uploadsPlaylistId,
  pageToken,
  signal,
}) {
  const params = new URLSearchParams({
    provider,
    uploadsPlaylistId,
    pageToken,
  });

  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}/channel/videos?${params.toString()}`,
      { signal }
    );
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Unable to load more videos.", { code: "NETWORK_ERROR" });
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to load more videos.", {
      status: response.status,
      code: data?.code || "LOAD_MORE_VIDEOS_FAILED",
    });
  }

  return {
    results: Array.isArray(data.results) ? data.results : [],
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchMoreChannelPlaylists({
  provider,
  channelId,
  pageToken,
  signal,
}) {
  const params = new URLSearchParams({
    provider,
    id: channelId,
    pageToken,
  });

  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}/channel/playlists?${params.toString()}`,
      { signal }
    );
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Unable to load more playlists.", {
      code: "NETWORK_ERROR",
    });
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to load more playlists.", {
      status: response.status,
      code: data?.code || "LOAD_MORE_PLAYLISTS_FAILED",
    });
  }

  return {
    results: Array.isArray(data.results) ? data.results : [],
    nextPageToken: data.nextPageToken || null,
  };
}

export async function searchChannelVideos({
  provider,
  channelId,
  query,
  pageToken = "",
  signal,
}) {
  const params = new URLSearchParams({
    provider,
    id: channelId,
    q: query,
  });
  if (pageToken) {
    params.set("pageToken", pageToken);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/channel/search?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the StudyFlow server to search this channel.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new ApiError(
      data?.error || "Failed to search channel videos.",
      {
        status: response.status,
        code: data?.code || "CHANNEL_SEARCH_FAILED",
      }
    );
  }

  return {
    provider: data.provider,
    query: data.query,
    results: Array.isArray(data.results) ? data.results : [],
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchPlaylistDetails({ provider, playlistId, signal }) {
  const params = new URLSearchParams({
    provider,
    id: playlistId,
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/playlist?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the StudyFlow server to load playlist details.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new ApiError(
      data?.error || "Failed to load playlist details.",
      {
        status: response.status,
        code: data?.code || "PLAYLIST_LOAD_FAILED",
      }
    );
  }

  return {
    provider: data.provider,
    playlist: data.playlist || null,
    videos: Array.isArray(data.videos) ? data.videos : [],
  };
}

export async function fetchSharedVideos({ page = 1, limit = 24, signal } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/shared-videos?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the StudyFlow server to load shared videos.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to load shared videos.", {
      status: response.status,
      code: data?.code || "SHARED_VIDEOS_LOAD_FAILED",
    });
  }

  return {
    videos: Array.isArray(data.videos) ? data.videos : [],
    total: data.total ?? 0,
    page: data.page ?? page,
    totalPages: data.totalPages ?? 1,
    hasMore: Boolean(data.hasMore),
  };
}

export async function addSharedVideo({ url }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/shared-videos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new ApiError(
      "Unable to reach the StudyFlow server to save this video.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to save shared video.", {
      status: response.status,
      code: data?.code || "SHARED_VIDEO_SAVE_FAILED",
    });
  }

  return {
    video: data.video,
    message: data.message || "Video saved to Shared Videos.",
  };
}

export async function deleteSharedVideo({ id }) {
  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}/shared-videos/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
  } catch {
    throw new ApiError(
      "Unable to reach the StudyFlow server to delete this video.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(data?.error || "Failed to delete shared video.", {
      status: response.status,
      code: data?.code || "SHARED_VIDEO_DELETE_FAILED",
    });
  }

  return {
    id: data.id,
    message: data.message || "Shared video deleted.",
  };
}
