function showToast(message, type = "error") {
  const toast = document.createElement("div");
  toast.style.cssText = `
    position: fixed;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    padding: 2px 8px;
    border-radius: 100px;
    font-size: 12px;
    backdrop-filter: blur(50px);
    -webkit-backdrop-filter: blur(50px);
    background: rgba(255, 255, 255, 0.8);
    border: 0.8px solid rgba(0, 0, 0, 0.05);
    color: ${type === "error" ? "#dc3545" : "#2c46f1"};
    display: flex;
    align-items: center;
    gap: 5px;
    z-index: 10000;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// 添加快捷键处理函数
function handleHotkey(event) {
  // 如果是在输入框中，不处理快捷键
  if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") {
    return;
  }

  // 获取当前文章ID
  const cardIdMatch = location.href.match(/\/cards\/(\d+)/) || location.href.match(/\/my\/card\?id=(\d+)/);
  if (!cardIdMatch) return;

  const cardId = cardIdMatch[1];

  // 构建按键组合字符串
  let keyCombo = "";
  if (event.ctrlKey) keyCombo += "Ctrl+";
  if (event.altKey) keyCombo += "Alt+";
  if (event.shiftKey) keyCombo += "Shift+";
  if (event.metaKey) keyCombo += "Meta+"; // Command 键 (Mac)

  // 添加主键
  // 如果是功能键，直接使用 key
  if (event.key.startsWith("F") && /F\d+/.test(event.key)) {
    keyCombo += event.key;
  } else {
    // 否则转换为大写
    keyCombo += event.key.toUpperCase();
  }

  // 获取快捷键设置
  chrome.storage.local.get(["enableHotkeys", "enableAiHotkey", "aiHotkey", "enableStarHotkey", "starHotkey", "enableArchiveHotkey", "archiveHotkey", "enableDeleteHotkey", "deleteHotkey"], async (result) => {
    if (!result.enableHotkeys) return;

    if (result.enableAiHotkey && keyCombo === result.aiHotkey) {
      const button = document.querySelector(".ai-classify-button");
      if (button) {
        button.click();
      }
    } else if (result.enableStarHotkey && keyCombo === result.starHotkey) {
      await toggleStar(cardId);
    } else if (result.enableArchiveHotkey && keyCombo === result.archiveHotkey) {
      await toggleArchive(cardId);
    } else if (result.enableDeleteHotkey && keyCombo === result.deleteHotkey) {
      if (confirm("确定要删除这篇文章吗？")) {
        await deleteArticle(cardId);
      }
    }
  });
}

// 添加快捷键监听
document.addEventListener("keydown", handleHotkey);

new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    console.log("URL changed:", url);
    lastUrl = url;
    checkAndProcessPage();
  }
}).observe(document, { subtree: true, childList: true });

// 初始检查
checkAndProcessPage();
