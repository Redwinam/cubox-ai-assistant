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
