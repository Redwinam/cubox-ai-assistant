function renderCategories() {
  const container = document.getElementById("categoriesList");

  // 过滤掉没有标题的分类，但只用于显示
  const validCategories = categories.filter((category) => category.groupName && category.groupName.trim());

  container.replaceChildren();
  validCategories.forEach((category) => {
    const row = document.createElement("tr");
    const details = document.createElement("td");
    const name = document.createElement("div");
    name.className = "category-name";
    name.textContent = category.groupName;
    const id = document.createElement("div");
    id.className = "category-id";
    id.textContent = `ID: ${category.groupId}`;
    details.append(name, id);
    const descriptionCell = document.createElement("td");
    const textarea = document.createElement("textarea");
    textarea.className = "description-input";
    textarea.placeholder = "添加分类描述，帮助 AI 更准确地进行分类...";
    textarea.dataset.groupId = category.groupId;
    textarea.value = category.description || "";
    descriptionCell.appendChild(textarea);
    row.append(details, descriptionCell);
    container.appendChild(row);
  });

  // 更新分类数量状态
  const categoryStatus = document.getElementById("categoryStatus");
  if (categoryStatus) {
    categoryStatus.textContent = `共 ${validCategories.length} 个分类`;
    categoryStatus.className = "status success";
  }

  // 为所有 textarea 添加事件监听器
  document.querySelectorAll(".description-input").forEach((textarea) => {
    // 自动调整高度
    autoResizeTextarea(textarea);

    // 添加输入事件监听器
    textarea.addEventListener("input", () => {
      autoResizeTextarea(textarea);
    });

    // 添加失焦事件监听器
    textarea.addEventListener("blur", () => {
      const groupId = textarea.dataset.groupId;
      updateDescription(groupId, textarea.value);
    });
  });
}

// 修改为普通函数
function updateDescription(groupId, value) {
  // 在完整的 categories 数组中查找和更新
  const category = categories.find((c) => c.groupId === groupId);
  if (category) {
    category.description = value;
    console.log(`Updating description for category ${groupId}:`, value);

    // 立即保存到 storage
    chrome.storage.local.set({ categories }, () => {
      console.log("Categories saved after description update:", categories);
      showStatus("描述已保存", "success", true);
    });
  }
}

// 自动调整 textarea 高度的函数
function autoResizeTextarea(textarea) {
  // 设置一个较小的初始高度
  textarea.style.height = "32px";

  // 计算实际需要的高度
  const scrollHeight = textarea.scrollHeight;

  // 如果内容只有一行，保持最小高度
  if (scrollHeight <= 32) {
    textarea.style.height = "32px";
  } else {
    textarea.style.height = scrollHeight + "px";
  }
}

function showStatus(message, type, isCategory = false, elementId = "status") {
  const status = document.getElementById(elementId);
  const originalText = status.textContent;
  const isCountMessage = originalText.includes("共") && originalText.includes("个分类");

  status.textContent = message;
  status.className = `status ${type}`;

  if (!isCountMessage) {
    setTimeout(() => {
      status.textContent = "";
      status.className = "status";
      // 如果是分类状态，且之前显示的是分类数量，则恢复显示分类数量
      if (isCategory && categories.length > 0) {
        const validCategories = categories.filter((category) => category.groupName && category.groupName.trim());
        status.textContent = `共 ${validCategories.length} 个分类`;
        status.className = "status success";
      }
    }, 3000);
  }
}

// 添加保存快捷键设置的函数
function saveHotkeySettings() {
  const enableHotkeys = document.getElementById("enableHotkeys").checked;
  const enableAiHotkey = document.getElementById("enableAiHotkey").checked;
  const aiHotkey = document.getElementById("aiHotkey").value;
  const enableStarHotkey = document.getElementById("enableStarHotkey").checked;
  const starHotkey = document.getElementById("starHotkey").value;
  const enableArchiveHotkey = document.getElementById("enableArchiveHotkey").checked;
  const archiveHotkey = document.getElementById("archiveHotkey").value;
  const enableDeleteHotkey = document.getElementById("enableDeleteHotkey").checked;
  const deleteHotkey = document.getElementById("deleteHotkey").value;

  try {
    // 验证快捷键是否重复
    if (enableHotkeys) {
      const enabledHotkeys = [];
      if (enableAiHotkey) enabledHotkeys.push(aiHotkey);
      if (enableStarHotkey) enabledHotkeys.push(starHotkey);
      if (enableArchiveHotkey) enabledHotkeys.push(archiveHotkey);
      if (enableDeleteHotkey) enabledHotkeys.push(deleteHotkey);

      const uniqueHotkeys = new Set(enabledHotkeys);
      if (uniqueHotkeys.size !== enabledHotkeys.length) {
        showStatus("快捷键不能重复", "error", false, "hotkeyStatus");
        return;
      }
    }

    // 保存设置
    chrome.storage.local.set(
      {
        enableHotkeys,
        enableAiHotkey,
        aiHotkey,
        enableStarHotkey,
        starHotkey,
        enableArchiveHotkey,
        archiveHotkey,
        enableDeleteHotkey,
        deleteHotkey,
      },
      () => {
        showStatus("快捷键设置已保存", "success", false, "hotkeyStatus");
      }
    );
  } catch (error) {
    showStatus(error.message, "error", false, "hotkeyStatus");
  }
}
