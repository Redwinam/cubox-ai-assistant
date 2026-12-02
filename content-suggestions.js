function showSuggestions(suggestions = [], tags = []) {
  // 确保 suggestions 是数组
  if (!Array.isArray(suggestions)) {
    console.error("Invalid suggestions format:", suggestions);
    showToast("分类建议格式错误", "error");
    return;
  }

  // 过滤掉没有标题的分类
  const validSuggestions = suggestions.filter((suggestion) => suggestion && suggestion.groupName && suggestion.groupName.trim());

  // 如果没有有效的建议，直接返回
  if (validSuggestions.length === 0) {
    showToast("未找到合适的分类建议", "error");
    return;
  }

  // 确保 tags 是数组
  if (!Array.isArray(tags)) {
    tags = [];
  }

  // 移除可能已存在的建议框
  const existingContainer = document.querySelector(".cubox-ai-suggestions");
  if (existingContainer) {
    existingContainer.remove();
  }

  // 判断是否是新版页面
  const isNewVersion = location.href.includes("/cards/");
  const readerSelector = isNewVersion ? "#reader" : "#cubox-reader";

  // 获取 reader div
  const readerDiv = document.querySelector(readerSelector);
  if (!readerDiv) return;

  // 创建分类建议UI
  const container = document.createElement("div");
  container.className = "cubox-ai-suggestions";
  container.style.cssText = `
    position: absolute;
    top: ${isNewVersion ? "60px" : "120px"};
    right: 20px;
    background: rgba(255, 255, 255, 0.8);
    backdrop-filter: blur(30px);
    -webkit-backdrop-filter: blur(30px);
    padding: 4px;
    border-radius: 8px;
    border: 3px solid rgba(153, 153, 153, 0.2);
    box-shadow: 0 8px 32px 0 rgba(24, 24, 24, 0.12);
    min-width: 200px;
    max-width: 300px;
    z-index: 9999;
  `;

  // 分类部分
  const categoriesHtml = `
    <div class="categories-section" style="margin-bottom: 12px;">
      <div style="
        height: 40px;
        border-radius: 4px;
        background: radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1;
        display: flex;
        padding: 0 10px;
        justify-content: space-between;
        align-items: center;
        color: #fff;
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 4px;
      ">
        <span>推荐分类</span>
        <span style="
          background: #fff;
          color: #6a6a6b;
          border-radius: 3px;
          padding: 0 4px;
          font-size: 12px;
          height: 18px;
          display: flex;
          align-items: center;
        ">${validSuggestions.length}</span>
      </div>
      <div class="suggestions-list" style="display: flex; flex-direction: column; gap: 4px; padding: 4px;">
        ${validSuggestions
          .map(
            (suggestion) => `
          <button class="suggestion-btn" data-index="${validSuggestions.indexOf(suggestion)}" style="
            height: 40px;
            border-radius: 4px;
            border: none;
            background: none;
            display: flex;
            padding: 0 10px;
            align-items: center;
            color: #191919;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            width: 100%;
            text-align: left;
            border: 1px solid transparent;
          "></button>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  // 标签部分
  const tagsHtml =
    tags.length > 0
      ? `
    <div class="tags-section">
      <div style="
        height: 40px;
        border-radius: 4px;
        background: radial-gradient(100% 100% at 50% 100%, rgba(255, 255, 255, 0) 0%, rgba(189, 138, 184, 0.25) 100%), #2c46f1;
        display: flex;
        padding: 0 10px;
        justify-content: space-between;
        align-items: center;
        color: #fff;
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 4px;
      ">
        <span>推荐标签</span>
        <span style="
          background: #fff;
          color: #6a6a6b;
          border-radius: 3px;
          padding: 0 4px;
          font-size: 12px;
          height: 18px;
          display: flex;
          align-items: center;
        ">${tags.length}</span>
      </div>
      <div class="tags-list" style="display: flex; flex-wrap: wrap; gap: 8px; padding: 8px;">
        ${tags
          .map(
            (tag) => `
          <button class="tag-btn" style="
            height: 28px;
            border-radius: 14px;
            border: none;
            background: #f2f3f5;
            display: flex;
            padding: 0 12px;
            align-items: center;
            color: #191919;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            border: 1px solid transparent;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            transition: all 0.2s ease;
          "></button>
        `
          )
          .join("")}
      </div>
    </div>
  `
      : "";

  container.innerHTML = categoriesHtml + tagsHtml;

  container.querySelectorAll(".suggestion-btn").forEach((btn, index) => {
    btn.dataset.groupId = validSuggestions[index].groupId;
    btn.textContent = validSuggestions[index].groupName;
  });
  container.querySelectorAll(".tag-btn").forEach((btn, index) => { btn.textContent = tags[index]; });

  // 直接将建议框添加到 reader div
  readerDiv.appendChild(container);

  // 添加分类按钮事件
  container.querySelectorAll(".suggestion-btn").forEach((btn) => {
    btn.addEventListener("mouseover", () => {
      btn.style.border = "1px solid rgba(0, 0, 0, 0.05)";
      btn.style.background = "rgba(0, 0, 0, 0.05)";
    });

    btn.addEventListener("mouseout", () => {
      btn.style.border = "1px solid transparent";
      btn.style.background = "none";
    });

    btn.addEventListener("click", async () => {
      const groupId = btn.dataset.groupId;
      await applyClassification(groupId);

      // 获取当前的标签功能状态
      chrome.storage.local.get(["enableTags"], async (result) => {
        if (!result.enableTags) {
          // 如果标签功能未启用，直接移除整个建议框
          const existingContainer = document.querySelector(".cubox-ai-suggestions");
          if (existingContainer) {
            existingContainer.remove();
          }
          const button = document.querySelector(".ai-classify-button");
          if (button) {
            resetButton(button);
          }
        } else {
          // 如果标签功能已启用，只隐藏分类部分
          const categoriesSection = container.querySelector(".categories-section");
          if (categoriesSection) {
            categoriesSection.style.display = "none";
          }
        }
      });
    });
  });

  // 添加标签按钮事件
  container.querySelectorAll(".tag-btn").forEach((btn) => {
    btn.addEventListener("mouseover", () => {
      if (!btn.disabled) {
        btn.style.background = "#e9eaec";
      }
    });

    btn.addEventListener("mouseout", () => {
      if (!btn.disabled) {
        btn.style.background = "#f2f3f5";
      }
    });

    btn.addEventListener("click", async () => {
      const tagName = btn.textContent.trim();
      await applyTag(tagName);

      // 获取当前的标签功能状态
      chrome.storage.local.get(["enableTags"], async (result) => {
        if (!result.enableTags) {
          // 如果标签功能未启用，点击标签后关闭整个弹出框并重置按钮
          const existingContainer = document.querySelector(".cubox-ai-suggestions");
          if (existingContainer) {
            existingContainer.remove();
          }
          const button = document.querySelector(".ai-classify-button");
          if (button) {
            resetButton(button);
          }
        } else {
          // 如果标签功能已启用，保持原有行为
          btn.style.cssText = `
            height: 28px;
            border-radius: 14px;
            border: none;
            background: #e8f3ff;
            display: flex;
            padding: 0 12px;
            align-items: center;
            color: #2c46f1;
            font-size: 13px;
            font-weight: 500;
            cursor: default;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            transition: all 0.2s ease;
          `;
          btn.disabled = true;
        }
      });
    });
  });
}

// 切换星标状态
