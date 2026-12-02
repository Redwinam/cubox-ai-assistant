async function toggleStar(cardId) {
  try {
    // 先获取当前文章信息
    const response = await fetch(`https://cubox.pro/c/api/norm/card/visit/${cardId}`, {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
    });

    if (!response.ok) {
      throw new Error("获取文章信息失败");
    }

    const data = await response.json();
    const currentStarStatus = data.data.hasStar || false;

    // 发送切换请求
    const toggleResponse = await fetch("https://cubox.pro/c/api/v3/search_engine/update", {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
      body: `userSearchEngineID=${cardId}&starTarget=${!currentStarStatus}`,
    });

    if (toggleResponse.ok) {
      showToast(currentStarStatus ? "已取消星标" : "已添加星标", "success");
    } else {
      throw new Error("切换星标失败");
    }
  } catch (error) {
    console.error("切换星标失败:", error);
    showToast("切换星标失败，请重试");
  }
}

// 归档文章
async function toggleArchive(cardId) {
  try {
    // 直接发送归档请求
    const response = await fetch("https://cubox.pro/c/api/v3/search_engine/update", {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
      body: `userSearchEngineID=${cardId}&archiving=true`,
    });

    if (response.ok) {
      showToast("已归档", "success");
    } else {
      throw new Error("归档失败");
    }
  } catch (error) {
    console.error("归档失败:", error);
    showToast("归档失败，请重试");
  }
}

// 删除文章
async function deleteArticle(cardId) {
  try {
    const response = await fetch(`https://cubox.pro/c/api/search_engine/delete/${cardId}`, {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
    });

    if (response.ok) {
      showToast("已删除", "success");
      // 延迟一下再跳转，让用户看到提示
      setTimeout(() => {
        window.location.href = "https://cubox.pro/my/inbox";
      }, 1000);
    } else {
      throw new Error("删除失败");
    }
  } catch (error) {
    console.error("删除失败:", error);
    showToast("删除失败，请重试");
  }
}

// 应用分类
async function applyClassification(groupId) {
  // 从 URL 中获取 cardId，支持两种格式
  const cardIdMatch = location.href.match(/\/cards\/(\d+)/) || location.href.match(/\/my\/card\?id=(\d+)/);
  const cardId = cardIdMatch[1];

  try {
    const response = await fetch("https://cubox.pro/c/api/v3/search_engine/update", {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
      body: `userSearchEngineID=${cardId}&groupId=${groupId}`,
    });

    if (response.ok) {
      showToast("分类成功！", "success");
    } else {
      throw new Error("分类失败");
    }
  } catch (error) {
    console.error("应用分类失败:", error);
    showToast("分类失败，请重试");
  }
}

// 应用标签
async function applyTag(tagName) {
  // 从 URL 中获取 cardId，支持两种格式
  const cardIdMatch = location.href.match(/\/cards\/(\d+)/) || location.href.match(/\/my\/card\?id=(\d+)/);
  const cardId = cardIdMatch[1];

  try {
    // 使用 encodeURIComponent 对标签名进行编码
    const encodedTagName = encodeURIComponent(tagName);
    const response = await fetch("https://cubox.pro/c/api/v3/search_engine/update", {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: {
        accept: "*/*",
        "content-type": "application/x-www-form-urlencoded",
        authorization: getCuboxToken(),
        origin: "https://cubox.pro",
        referer: "https://cubox.pro/",
      },
      body: `userSearchEngineID=${cardId}&linkedTagNames=${encodeURIComponent(JSON.stringify([{ name: tagName }]))}`,
    });

    if (response.ok) {
      showToast("标签已添加", "success");
    } else {
      throw new Error("添加标签失败");
    }
  } catch (error) {
    console.error("添加标签失败:", error);
    showToast("添加标签失败，请重试");
  }
}
