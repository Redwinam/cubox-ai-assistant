async function getCuboxToken() {
  try {
    // 获取当前标签页
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // 如果当前不在 Cubox 页面，提示用户
    if (!tab.url.includes("cubox.pro")) {
      throw new Error("请先打开 Cubox 网站");
    }

    // 从页面获取 token
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // 直接从 localStorage 获取 token
        const token = localStorage.getItem("token");

        // 如果有 token，尝试验证其有效性
        if (token) {
          // 立即发起一个验证请求
          return fetch("https://cubox.pro/c/api/v2/group/my", {
            signal: AbortSignal.timeout(30000),
            headers: {
              accept: "application/json",
              authorization: token,
            },
          })
            .then((response) => response.json())
            .then((data) => {
              if (data.code === 200) {
                return { token, valid: true };
              }
              return { token: null, valid: false };
            })
            .catch(() => ({ token: null, valid: false }));
        }

        return Promise.resolve({ token: null, valid: false });
      },
    });

    const { token, valid } = await result[0].result;

    if (!token || !valid) {
      throw new Error("请先登录 Cubox（在 Cubox 网站上）");
    }

    return token;
  } catch (error) {
    if (error.message.includes("Cannot access contents of url")) {
      throw new Error("请授予扩展访问 Cubox 网站的权限");
    }
    throw error;
  }
}

async function fetchCuboxCategories() {
  const button = document.getElementById("refreshCategories");
  const originalText = button.innerHTML;
  button.disabled = true;
  button.innerHTML = "<span>⌛</span> 更新中...";

  try {
    const token = await getCuboxToken();
    console.log("Token obtained successfully");

    const response = await fetch("https://cubox.pro/c/api/v2/group/my", {
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "application/json",
        authorization: token,
      },
    });

    if (!response.ok) {
      throw new Error("获取分类失败: " + response.status);
    }

    const data = await response.json();
    console.log("API response:", data);

    if (data.code !== 200) {
      throw new Error(data.message || "获取分类失败");
    }

    // 保存现有的描述信息
    const existingDescriptions = {};
    categories.forEach((category) => {
      if (category.description) {
        existingDescriptions[category.groupId] = category.description;
      }
    });

    // 合并新旧分类数据，保留描述信息
    const newCategories = data.data.map((category) => ({
      ...category,
      description: existingDescriptions[category.groupId] || "",
    }));

    // 更新分类数据
    categories = newCategories;

    // 保存到存储
    await chrome.storage.local.set({ categories });
    console.log("Saved updated categories:", categories);

    // 重新渲染分类列表
    renderCategories();

    showStatus("分类已更新", "success", true);
  } catch (error) {
    console.error("获取分类失败:", error);
    showStatus(error.message, "error", true);
  } finally {
    button.disabled = false;
    button.innerHTML = originalText;
  }
}
