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
      "Unable to connect to the VideoHub backend. Make sure the server is running.",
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

export async function searchVideos({ provider, query, type = "all", signal }) {
  const params = new URLSearchParams({
    provider,
    q: query,
    type,
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/search?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the VideoHub server. Check that the backend is running and VITE_API_BASE_URL is configured correctly.",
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
      "Unable to reach the VideoHub server to load channel details.",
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
    videos: Array.isArray(data.videos)
      ? data.videos
      : Array.isArray(data.results)
        ? data.results
        : [],
    playlists: Array.isArray(data.playlists) ? data.playlists : [],
    shelves: Array.isArray(data.shelves) ? data.shelves : [],
  };
}

export async function searchChannelVideos({
  provider,
  channelId,
  query,
  signal,
}) {
  const params = new URLSearchParams({
    provider,
    id: channelId,
    q: query,
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/channel/search?${params.toString()}`, {
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the VideoHub server to search this channel.",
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
      "Unable to reach the VideoHub server to load playlist details.",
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
