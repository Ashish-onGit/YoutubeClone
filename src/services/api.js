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

export async function fetchChannelVideos({ provider, channelId, signal }) {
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
      "Unable to reach the VideoHub server to load channel videos.",
      { code: "NETWORK_ERROR" }
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new ApiError(
      data?.error || "Failed to load channel videos.",
      {
        status: response.status,
        code: data?.code || "CHANNEL_LOAD_FAILED",
      }
    );
  }

  return {
    provider: data.provider,
    results: Array.isArray(data.results) ? data.results : [],
  };
}
