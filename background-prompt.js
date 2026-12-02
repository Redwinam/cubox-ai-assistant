function parseAISuggestions(aiResponse, userCategories) {
  console.log("Parsing AI response:", aiResponse);

  // 移除可能的空白字符
  const cleanResponse = aiResponse.trim();

  // 如果响应包含标签部分，则按标签分割
  const parts = cleanResponse.includes("标签：") ? cleanResponse.split(/标签：/) : [cleanResponse];
  const categoryPart = parts[0].trim();
  const tagsPart = parts[1] ? parts[1].trim() : "";

  // 解析分类ID，过滤掉空行和非ID内容
  const groupIds = categoryPart
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.includes("：") && !line.includes(":")); // 过滤掉包含冒号的行（可能是标题行）

  console.log("Extracted group IDs:", groupIds);

  // 查找对应的分类信息
  const suggestions = groupIds
    .map((groupId) => {
      const category = userCategories.find((cat) => cat.groupId === groupId);
      if (!category) {
        console.log(`Category not found for ID: ${groupId}`);
      }
      return category;
    })
    .filter(Boolean);

  // 解析标签
  let tags = [];
  if (tagsPart) {
    tags = tagsPart
      .split("\n")
      .map((tag) => tag.trim())
      .filter((tag) => tag)
      .slice(0, 5);
  }

  console.log("Final suggestions:", { categories: suggestions, tags });

  if (suggestions.length === 0) {
    console.error("No valid categories found in response. Raw response:", cleanResponse);
    console.error("Extracted group IDs:", groupIds);
    console.error("Available categories:", userCategories);
  }

  return { suggestions, tags };
}

// 构建 AI 提示
async function buildPrompt(article, categories, result) {
  // 合并标题、描述和内容
  let combinedContent = [article.title, article.description, article.content].filter(Boolean).join("\n\n");

  const originalLength = combinedContent.length;

  // 检查是否需要限制内容长度
  if (result.enableMaxLength && result.maxLength) {
    const maxLength = parseInt(result.maxLength);
    if (combinedContent.length > maxLength) {
      combinedContent = combinedContent.substring(0, maxLength) + "...（已截断）";
      console.log(`Content length reduced from ${originalLength} to ${maxLength} characters`);
    }
  }

  let prompt = `请根据以下文章内容，从给定的分类列表中选择最合适的3个分类。`;

  if (result.enableTags) {
    prompt += `同时，请为文章生成5个准确且相关的标签。`;
  }

  prompt += `

文章内容：${combinedContent}

可选分类：
${categories.map((cat) => `${cat.groupId}: ${cat.groupName}${cat.description ? ` (${cat.description})` : ""}`).join("\n")}

${
  result.enableTags
    ? `请按以下格式返回：
分类ID：（每行一个ID）

标签：（每行一个标签，不要带序号或符号）`
    : `请直接返回三个最匹配的分类ID，每行一个，不要其他任何文字`
}`;

  console.log("Generated prompt:", {
    titleLength: article.title.length,
    contentLength: combinedContent.length,
    categoriesCount: categories.length,
    totalPromptLength: prompt.length,
    wasContentTruncated: originalLength !== combinedContent.length,
    truncatedAmount: originalLength - combinedContent.length,
    enableTags: result.enableTags,
  });

  return prompt;
}
