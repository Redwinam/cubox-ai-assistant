function bindSuggestionEvents(container) {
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
