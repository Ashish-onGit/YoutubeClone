// Minimal service worker for StudyFlow PWA Share Target support.
// Intercepts POST /share-target from Android's share menu and redirects
// to the Shared Videos view with the extracted URL.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const extractUrl = (raw = "") => {
  const value = String(raw).trim();
  if (!value) return "";
  const match = value.match(/https?:\/\/[^\s"'<>]+/i);
  return match ? match[0] : value;
};

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);

  if (
    event.request.method === "POST" &&
    requestUrl.origin === self.location.origin &&
    requestUrl.pathname === "/share-target"
  ) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const sharedUrl = extractUrl(
            formData.get("url") || formData.get("text") || ""
          );
          const redirectUrl = new URL("/", self.location.origin);
          redirectUrl.searchParams.set("view", "shared");
          if (sharedUrl) {
            redirectUrl.searchParams.set("sharedUrl", sharedUrl);
          } else {
            redirectUrl.searchParams.set("shareError", "missing_url");
          }
          return Response.redirect(redirectUrl.toString(), 303);
        } catch {
          const fallbackUrl = new URL("/", self.location.origin);
          fallbackUrl.searchParams.set("view", "shared");
          fallbackUrl.searchParams.set("shareError", "invalid_share");
          return Response.redirect(fallbackUrl.toString(), 303);
        }
      })()
    );
  }
});
