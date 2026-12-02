let currentAnalysis = null;

async function fetchArticleDetails(cardId, button) {
  const request = { cardId, route: location.href, button };
  currentAnalysis = request;
  const token = getCuboxToken();
  console.log("Using token:", token ? "已获取" : "未获取");

  if (!token) {
    console.error("无法获取 Cubox token，请确保已登录");
    showToast("请先登录 Cubox");
    resetButton(button);
    return;
  }

  try {
    console.log("Fetching article details for card:", cardId);
    const response = await fetch(`https://cubox.pro/c/api/norm/card/visit/${cardId}`, {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: token,
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
    });

    const data = await response.json();
    if (currentAnalysis !== request || location.href !== request.route || !button.isConnected) return;
    console.log("API response:", data.code === 200 ? "成功" : "失败", data.code);

    if (data.code === 200) {
      const { title, content, description } = data.data;

      // 检查是否有足够的数据进行分析
      if (!title && !content && !description) {
        console.error("文章数据不完整：没有标题和内容");
        showToast("无法分析：文章没有任何内容");
        resetButton(button);
        return;
      }

      // 准备发送给 AI 的数据
      const articleData = {
        title: title || "",
        content: content || "",
        description: description || "",
      };

      console.log("Sending article data to background script");
      chrome.runtime.sendMessage({ type: "ANALYZE_ARTICLE", article: articleData }, (response) => {
        if (currentAnalysis !== request || location.href !== request.route || !button.isConnected) return;
        currentAnalysis = null;
        try {
          if (chrome.runtime.lastError) throw new Error(chrome.runtime.lastError.message);
          if (!response || response.status !== "success") throw new Error(response?.error || "分析失败");
          showSuggestions(response.suggestions, response.tags);
        } catch (error) {
          showToast(error.message || "分析失败");
        } finally {
          resetButton(button);
        }
      });
      showToast("正在分析文章...");
    } else {
      console.error("API 请求失败:", data);
      showToast("获取文章信息失败");
      resetButton(button);
    }
  } catch (error) {
    if (currentAnalysis !== request || location.href !== request.route || !button.isConnected) return;
    console.error("获取文章详情失败:", error);
    showToast("获取文章信息失败");
    resetButton(button);
  }
}

function resetButton(button) {
  if (button) {
    button.disabled = false;
    button.style.opacity = "1";
    button.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;">
        <path d="M12 8V4H8"/>
        <rect width="16" height="12" x="4" y="8" rx="2"/>
        <path d="M2 14h2"/>
        <path d="M20 14h2"/>
        <path d="M15 13v2"/>
        <path d="M9 13v2"/>
      </svg>
      AI 分类
    `;
    button.style.background = "radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1";
    button.style.boxShadow = "0 4px 8px 0 rgba(0, 0, 0, 0.06), 0 -2px 0 0 rgba(0, 0, 0, 0.15) inset";
  }
}

