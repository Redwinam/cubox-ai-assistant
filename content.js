// 监听页面 URL 变化
console.log("Content script loaded!");

let lastUrl = location.href;
let readerTimer = null;
console.log("Current URL:", lastUrl);

// 获取 Cubox token 的函数
function getCuboxToken() {
  const localToken = localStorage.getItem("token");
  if (localToken) {
    return localToken;
  }
  return null;
}

// 添加 AI 分类按钮
function addClassifyButton() {
  // 判断是否是新版页面
  const isNewVersion = location.href.includes("/cards/");
  const readerSelector = isNewVersion ? "#reader" : "#cubox-reader";

  // 等待 reader div 加载完成
  clearInterval(readerTimer);
  const route = location.href;
  const waitForReader = readerTimer = setInterval(() => {
    if (location.href !== route) { clearInterval(waitForReader); return; }
    const readerDiv = document.querySelector(readerSelector);
    if (readerDiv) {
      clearInterval(waitForReader);

      if (readerDiv.querySelector(".ai-classify-button")) return;
      document.querySelector(".ai-classify-button")?.remove();

      // 创建新按钮
      const button = document.createElement("button");
      button.className = "ai-classify-button";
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

      // Cubox 风格的按钮样式
      button.style.cssText = `
        position: absolute;
        top: ${isNewVersion ? "20px" : "80px"};
        right: 20px;
        height: 32px;
        padding: 0 12px;
        border-radius: 4px;
        background: radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1;
        box-shadow: 0 4px 8px 0 rgba(0, 0, 0, 0.06), 0 -2px 0 0 rgba(0, 0, 0, 0.15) inset;
        color: #fff;
        font-size: 14px;
        font-weight: 600;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: all 0.2s ease;
        z-index: 9999;
      `;

      // 添加悬停效果
      button.addEventListener("mouseover", () => {
        button.style.background =
          "linear-gradient(0deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.2) 100%), radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1";
      });

      button.addEventListener("mouseout", () => {
        button.style.background = "radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1";
      });

      // 添加点击效果
      button.addEventListener("mousedown", () => {
        button.style.background = "linear-gradient(0deg, rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.2) 100%), radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1";
        button.style.boxShadow = "none";
      });

      button.addEventListener("mouseup", () => {
        button.style.background = "radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1";
        button.style.boxShadow = "0 4px 8px 0 rgba(0, 0, 0, 0.06), 0 -2px 0 0 rgba(0, 0, 0, 0.15) inset";
      });

      // 添加点击事件
      button.addEventListener("click", () => {
        const cardIdMatch = location.href.match(/\/cards\/(\d+)/) || location.href.match(/\/my\/card\?id=(\d+)/);
        if (cardIdMatch) {
          button.disabled = true;
          button.style.opacity = "0.5";
          button.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;">
              <path d="M12 8V4H8"/>
              <rect width="16" height="12" x="4" y="8" rx="2"/>
              <path d="M2 14h2"/>
              <path d="M20 14h2"/>
              <path d="M15 13v2"/>
              <path d="M9 13v2"/>
            </svg>
            分析中...
          `;
          fetchArticleDetails(cardIdMatch[1], button);
        }
      });

      // 确保 reader div 是相对定位
      if (getComputedStyle(readerDiv).position === "static") {
        readerDiv.style.position = "relative";
      }

      // 直接将按钮添加到 reader div
      readerDiv.appendChild(button);

      // 同时更新建议框的位置
      const suggestionBox = document.querySelector(".cubox-ai-suggestions");
      if (suggestionBox) {
        suggestionBox.style.position = "absolute";
        suggestionBox.style.top = isNewVersion ? "60px" : "120px";
        suggestionBox.style.right = "20px";
      }
    }
  }, 100);

  // 5秒后清除定时器，避免无限等待
  setTimeout(() => clearInterval(waitForReader), 5000);
}

function checkAndProcessPage() {
  clearInterval(readerTimer);
  document.querySelector(".ai-classify-button")?.remove();
  console.log("Checking page...");

  // 清除可能存在的建议框
  const existingContainer = document.querySelector(".cubox-ai-suggestions");
  if (existingContainer) {
    existingContainer.remove();
  }

  // 匹配两种不同格式的 URL
  const cardIdMatch = location.href.match(/\/cards\/(\d+)/) || location.href.match(/\/my\/card\?id=(\d+)/);
  console.log("Card ID match:", cardIdMatch);

  if (cardIdMatch) {
    console.log("Found card ID:", cardIdMatch[1]);
    addClassifyButton();
  }
}

async function fetchArticleDetails(cardId, button) {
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
      chrome.runtime.sendMessage(
        {
          type: "ANALYZE_ARTICLE",
          article: articleData,
        },
        (response) => {
          if (chrome.runtime.lastError || !response || response.status !== "processing") {
            showToast(chrome.runtime.lastError?.message || "无法启动分析");
            resetButton(button);
          } else {
            showToast("正在分析文章...");
          }
        }
      );
    } else {
      console.error("API 请求失败:", data);
      showToast("获取文章信息失败");
      resetButton(button);
    }
  } catch (error) {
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

// 监听来自 background script 的分类建议
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const button = document.querySelector(".ai-classify-button");

  if (message.type === "CLASSIFICATION_SUGGESTIONS") {
    showSuggestions(message.suggestions, message.tags);
    resetButton(button);
  } else if (message.type === "CLASSIFICATION_ERROR") {
    console.error("Classification error:", message.error);
    showToast(message.error);
    resetButton(button);
  }
});
