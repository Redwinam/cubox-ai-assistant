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
