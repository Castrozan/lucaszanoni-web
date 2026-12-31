import { respondToSnapshotDataRequest } from "./snapshot-data-response.mjs";

async function respondToMediaRangeRequest(request, asset) {
  const isMedia = /^(audio|video)\//.test(
    asset.headers.get("Content-Type") ?? "",
  );
  if (!isMedia || asset.status !== 200) {
    return asset;
  }
  const headers = new Headers(asset.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
  const condition = request.headers.get("If-Range");
  const isStale = condition !== null && condition !== headers.get("ETag");
  if (request.method !== "GET" || !range || range[0] === "bytes=-" || isStale) {
    return new Response(asset.body, { status: 200, headers });
  }
  const content = await asset.arrayBuffer();
  const size = content.byteLength;
  const [, first, last] = range;
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(content.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, environment) {
    const incomingUrl = new URL(request.url);
    const mountPath = environment.APPLICATION_MOUNT_PATH;
    if (!mountPath || !mountPath.startsWith("/") || !mountPath.endsWith("/")) {
      return new Response("Application mount is not configured", {
        status: 503,
      });
    }
    if (mountPath !== "/" && incomingUrl.pathname === mountPath.slice(0, -1)) {
      incomingUrl.pathname += "/";
      return new Response(null, {
        status: 308,
        headers: { Location: incomingUrl.toString() },
      });
    }
    if (!incomingUrl.pathname.startsWith(mountPath)) {
      return new Response("Application path not found", { status: 404 });
    }
    const snapshotDataResponse = await respondToSnapshotDataRequest(
      request,
      environment,
      mountPath,
    );
    if (snapshotDataResponse) {
      return snapshotDataResponse;
    }
    const assetUrl = new URL(incomingUrl);
    const assetPath = incomingUrl.pathname.slice(mountPath.length - 1);
    assetUrl.pathname = assetPath === "/" ? "/index.html" : assetPath;
    const asset = await environment.ASSETS.fetch(
      new Request(assetUrl, request),
    );
    return respondToMediaRangeRequest(request, asset);
  },
};
