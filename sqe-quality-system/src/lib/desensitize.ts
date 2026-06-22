/**
 * 脱敏工具 — 防止将系统内部 UUID / 长哈希值打印到正式报告上。
 *
 * 规则：
 *   1. 标准 UUID 格式 (8-4-4-4-12 hex)：截取前 4 位 + "..."
 *      例: "a1b2c3d4-e5f6-7890-abcd-ef1234567890" → "a1b2..."
 *   2. 纯 hex 长串 (≥ 28 字符，无空格)：视作哈希，截取前 4 位 + "..."
 *   3. 普通中文 / 英文姓名：原样返回
 */
function isUuidOrHash(value: string): boolean {
  // 标准 UUID
  if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    return true;
  }
  // 长 hex 串（无分隔符）
  if (/^[0-9a-f]{28,}$/i.test(value)) {
    return true;
  }
  return false;
}

/**
 * 对责任人字段进行脱敏处理。
 * 如果值为 null / undefined / 空字符串，返回 "—"。
 * 如果检测为 UUID 或长哈希，截取前 4 位 + "…"。
 * 否则原样返回。
 */
export function desensitizeSqe(value: string | null | undefined): string {
  if (!value || value.trim() === '') return '—';
  const trimmed = value.trim();
  if (isUuidOrHash(trimmed)) {
    return trimmed.slice(0, 4) + '…';
  }
  return trimmed;
}
