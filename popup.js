let categories = [];

document.addEventListener("DOMContentLoaded", () => {
  // 加载已保存的设置
  loadSettings();

  // 初始化标签页切换
  initializeTabs();

  // 绑定按钮事件
  document.getElementById("saveButton").addEventListener("click", saveSettings);
  document.getElementById("refreshCategories").addEventListener("click", fetchCuboxCategories);

  // 绑定字数限制复选框事件
  const enableMaxLength = document.getElementById("enableMaxLength");
  const maxLength = document.getElementById("maxLength");
  const lengthInput = maxLength.parentElement;

  enableMaxLength.addEventListener("change", () => {
    maxLength.disabled = !enableMaxLength.checked;
    lengthInput.classList.toggle("disabled", !enableMaxLength.checked);
    if (enableMaxLength.checked && !maxLength.value) {
      maxLength.value = "2000"; // 默认值
    }
  });

  // 绑定生成标签复选框事件
  const enableTags = document.getElementById("enableTags");
  enableTags.addEventListener("change", () => {
    // 直接保存设置
    chrome.storage.local.set({ enableTags: enableTags.checked }, () => {
      showStatus("设置已保存", "success");
    });
  });

  // 绑定快捷键总开关事件
  const enableHotkeys = document.getElementById("enableHotkeys");
  const hotkeysSettings = document.getElementById("hotkeysSettings");

  enableHotkeys.addEventListener("change", () => {
    hotkeysSettings.style.display = enableHotkeys.checked ? "block" : "none";
  });

  // 绑定快捷键输入框事件
  const hotkeyInputs = document.querySelectorAll(".hotkey-input");
  hotkeyInputs.forEach((input) => {
    input.addEventListener("keydown", (e) => {
      e.preventDefault();

      // 构建快捷键组合字符串
      let keyCombo = [];
      if (e.ctrlKey) keyCombo.push("Ctrl");
      if (e.altKey) keyCombo.push("Alt");
      if (e.shiftKey) keyCombo.push("Shift");
      if (e.metaKey) keyCombo.push("Meta"); // Command 键 (Mac)

      // 添加主键
      const key = e.key;
      // 如果是修饰键本身，不添加
      if (!["Control", "Alt", "Shift", "Meta"].includes(key)) {
        // 如果是功能键，直接使用
        if (key.startsWith("F") && /F\d+/.test(key)) {
          keyCombo.push(key);
        } else if (key.length === 1) {
          // 如果是单个字符，转换为大写
          keyCombo.push(key.toUpperCase());
        }
      }

      // 更新输入框的值
      if (keyCombo.length > 0) {
        input.value = keyCombo.join("+");
      }
    });
  });

  // 添加快捷键保存按钮事件
  document.getElementById("saveHotkeysButton").addEventListener("click", saveHotkeySettings);
});

function initializeTabs() {
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      // 移除所有活动状态
      tabs.forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((content) => content.classList.remove("active"));

      // 设置当前标签页为活动状态
      tab.classList.add("active");
      const tabId = tab.dataset.tab;
      document.getElementById(tabId).classList.add("active");
    });
  });
}

function loadSettings() {
  chrome.storage.local.get(
    [
      "apiKey",
      "apiEndpoint",
      "model",
      "categories",
      "enableMaxLength",
      "maxLength",
      "enableTags",
      "enableHotkeys",
      "enableAiHotkey",
      "aiHotkey",
      "enableStarHotkey",
      "starHotkey",
      "enableArchiveHotkey",
      "archiveHotkey",
      "enableDeleteHotkey",
      "deleteHotkey",
    ],
    (result) => {
      if (result.apiKey) {
        document.getElementById("apiKey").value = result.apiKey;
      }
      if (result.apiEndpoint) {
        document.getElementById("apiEndpoint").value = result.apiEndpoint;
      }
      if (result.model) {
        document.getElementById("model").value = result.model;
      }
      if (result.categories) {
        categories = result.categories;
        renderCategories();
      }

      // 加载字数限制设置
      const enableMaxLength = document.getElementById("enableMaxLength");
      const maxLength = document.getElementById("maxLength");
      const lengthInput = maxLength.parentElement;

      enableMaxLength.checked = result.enableMaxLength || false;
      maxLength.disabled = !enableMaxLength.checked;
      lengthInput.classList.toggle("disabled", !enableMaxLength.checked);
      if (result.maxLength) {
        maxLength.value = result.maxLength;
      }

      // 加载标签设置
      const enableTags = document.getElementById("enableTags");
      enableTags.checked = result.enableTags || false;

      // 加载快捷键设置
      const enableHotkeys = document.getElementById("enableHotkeys");
      const hotkeysSettings = document.getElementById("hotkeysSettings");

      enableHotkeys.checked = result.enableHotkeys || false;
      hotkeysSettings.style.display = enableHotkeys.checked ? "block" : "none";

      // 加载各个快捷键设置
      document.getElementById("enableAiHotkey").checked = result.enableAiHotkey || false;
      document.getElementById("aiHotkey").value = result.aiHotkey || "F";
      document.getElementById("enableStarHotkey").checked = result.enableStarHotkey || false;
      document.getElementById("starHotkey").value = result.starHotkey || "S";
      document.getElementById("enableArchiveHotkey").checked = result.enableArchiveHotkey || false;
      document.getElementById("archiveHotkey").value = result.archiveHotkey || "A";
      document.getElementById("enableDeleteHotkey").checked = result.enableDeleteHotkey || false;
      document.getElementById("deleteHotkey").value = result.deleteHotkey || "D";
    }
  );
}

function saveSettings() {
  const apiKey = document.getElementById("apiKey").value.trim();
  const apiEndpoint = document.getElementById("apiEndpoint").value.trim();
  const model = document.getElementById("model").value.trim();
  const enableMaxLength = document.getElementById("enableMaxLength").checked;
  const maxLength = document.getElementById("maxLength").value;
  const enableTags = document.getElementById("enableTags").checked;
  const enableHotkeys = document.getElementById("enableHotkeys").checked;
  const enableStarHotkey = document.getElementById("enableStarHotkey").checked;
  const starHotkey = document.getElementById("starHotkey").value;
  const enableArchiveHotkey = document.getElementById("enableArchiveHotkey").checked;
  const archiveHotkey = document.getElementById("archiveHotkey").value;
  const enableDeleteHotkey = document.getElementById("enableDeleteHotkey").checked;
  const deleteHotkey = document.getElementById("deleteHotkey").value;

  try {
    // 验证必填字段
    if (!apiKey) {
      throw new Error("请输入 API Key");
    }

    if (!model) {
      throw new Error("请输入模型名称");
    }

    // 验证字数限制
    if (enableMaxLength) {
      const lengthValue = parseInt(maxLength);
      if (!lengthValue || lengthValue < 100) {
        throw new Error("请输入有效的字数限制（至少 100 字）");
      }
    }

    // 验证快捷键是否重复
    if (enableHotkeys) {
      const enabledHotkeys = [];
      if (enableStarHotkey) enabledHotkeys.push(starHotkey);
      if (enableArchiveHotkey) enabledHotkeys.push(archiveHotkey);
      if (enableDeleteHotkey) enabledHotkeys.push(deleteHotkey);

      const uniqueHotkeys = new Set(enabledHotkeys);
      if (uniqueHotkeys.size !== enabledHotkeys.length) {
        throw new Error("快捷键不能重复");
      }
    }

    // 保存设置
    chrome.storage.local.set(
      {
        apiKey,
        apiEndpoint: apiEndpoint || "https://api.openai.com/v1/chat/completions",
        model: model || "gpt-3.5-turbo",
        enableMaxLength,
        maxLength: enableMaxLength ? maxLength : null,
        enableTags,
        enableHotkeys,
        enableStarHotkey,
        starHotkey,
        enableArchiveHotkey,
        archiveHotkey,
        enableDeleteHotkey,
        deleteHotkey,
      },
      () => {
        showStatus("设置已保存", "success");
      }
    );
  } catch (error) {
    showStatus(error.message, "error");
  }
}

// 从页面获取 token
