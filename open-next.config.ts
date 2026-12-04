import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Prerendered pages are served straight from Workers Static Assets, so the app
// needs no R2, KV, D1 or Durable Object bindings. This cache is read-only: it
// does not support revalidation, so every page must be either fully static or
// rendered per request.
export default defineCloudflareConfig({
	incrementalCache: staticAssetsIncrementalCache,
	enableCacheInterception: true,
});
