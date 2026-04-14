/**
 * Cloudflare Pages Functions middleware
 *
 * - 用環境變數 TARGET_URL 設定目標網站
 * - 會將「進站 path」與「query」帶到目標（預設行為）
 */

function joinPath(basePath, incomingPath) {
  const a = (basePath || "/").replace(/\/+$/, "");
  const b = (incomingPath || "/").replace(/^\/+/, "");
  const joined = (a ? a : "") + "/" + b;
  return joined.replace(/\/{2,}/g, "/") || "/";
}

function pickTarget(requestUrl, env) {
  if (env && typeof env.TARGET_URL === "string" && env.TARGET_URL.trim()) {
    return env.TARGET_URL.trim();
  }

  return "";
}

export async function onRequest(context) {
  const { request, env } = context;
  const incoming = new URL(request.url);

  const rawTarget = pickTarget(request.url, env);
  if (!rawTarget) {
    return new Response(
      "Missing TARGET_URL. Set a Pages env var TARGET_URL.",
      { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  let targetBase;
  try {
    targetBase = new URL(rawTarget);
  } catch {
    return new Response("Invalid TARGET_URL.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // 只允許 http/https，避免 javascript: 之類的 scheme
  if (targetBase.protocol !== "https:" && targetBase.protocol !== "http:") {
    return new Response("Invalid TARGET_URL protocol.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // 保留目標原本的 pathname（例如你想 redirect 到 https://a.com/base/...）
  const out = new URL(targetBase.toString());
  out.pathname = joinPath(targetBase.pathname, incoming.pathname);
  out.search = incoming.search;

  // 預設用 302；如果你確定永久，改成 301
  return Response.redirect(out.toString(), 302);
}

