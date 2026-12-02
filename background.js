importScripts("api-validation.js", "background-prompt.js");

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "ANALYZE_ARTICLE") return false;
  Promise.resolve()
    .then(() => {
      if (!sender.tab || !Number.isInteger(sender.tab.id)) throw new Error("无效的请求来源");
      if (!message.article || typeof message.article !== "object") throw new Error("文章数据无效");
      return handleAnalysis(message.article);
    })
    .then((result) => sendResponse({ status: "success", ...result }))
    .catch((error) => {
      console.error("Analysis failed:", error);
      sendResponse({ status: "error", error: error.name === "TimeoutError" ? "AI 请求超时，请重试" : error.message || "分析失败" });
    });
  return true;
});

async function handleAnalysis(article) {
  const config = await chrome.storage.local.get(["apiKey", "apiEndpoint", "model", "categories", "enableMaxLength", "maxLength", "enableTags"]);
  const { apiKey, endpoint } = validateApiConfig(config.apiKey, config.apiEndpoint);
  if (typeof config.model !== "string" || !config.model.trim()) throw new Error("请先配置模型名称");
  if (!Array.isArray(config.categories) || !config.categories.length) throw new Error("请先配置分类数据");
  const prompt = await buildPrompt(article, config.categories, config);
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(30000),
    redirect: "error",
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: config.model.trim(), messages: [{ role: "user", content: prompt }], temperature: 0.7 }),
  });
  if (!response.ok) throw new Error(`API request failed: ${response.status} - ${await response.text()}`);
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Invalid API response format");
  const { suggestions, tags } = parseAISuggestions(content, config.categories);
  if (!suggestions.length) throw new Error("No valid categories found in AI response");
  return { suggestions, tags: config.enableTags ? tags : [] };
}
