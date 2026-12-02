const DEFAULT_API_ENDPOINT = "https://api.openai.com/v1/chat/completions";

function validateApiConfig(apiKey, endpoint) {
  if (typeof apiKey !== "string" || !apiKey.trim() || /[\r\n\x00-\x1f\x7f]/.test(apiKey)) {
    throw new Error("请输入有效的 API Key");
  }
  let url;
  try {
    url = new URL(endpoint || DEFAULT_API_ENDPOINT);
  } catch {
    throw new Error("请输入有效的 API 端点 URL");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || (url.protocol !== "https:" && !(url.protocol === "http:" && local))) {
    throw new Error("API 端点必须使用 HTTPS，本地地址可使用 HTTP，且不能包含用户凭据");
  }
  return { apiKey: apiKey.trim(), endpoint: url.href };
}
