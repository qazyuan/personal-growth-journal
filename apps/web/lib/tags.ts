export function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== "string")) throw new Error("标签格式无效");
  const tags = [...new Set((value as string[]).map((tag) => tag.trim()).filter(Boolean))];
  if (tags.length > 10 || tags.some((tag) => tag.length > 30 || /[,，\n\r]/.test(tag))) {
    throw new Error("最多添加 10 个标签，每个最多 30 字，标签内不能含逗号或换行");
  }
  return tags;
}

export function parseTagInput(value: string): string[] {
  return normalizeTags(value.split(/[,，\n]/));
}
