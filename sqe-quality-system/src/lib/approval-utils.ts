// ──────────────────────────────────────────────
// 审批相关工具函数（纯函数，非 Server Action）
// ──────────────────────────────────────────────

const APPROVAL_ROLES = [
  { role: 'sqe', label: 'SQE' },
  { role: 'rd', label: '研发' },
  { role: 'quality_leader', label: '质量领导' },
  { role: 'project_leader', label: '项目领导' },
];

const NOTIFICATION_RECIPIENTS = [
  { recipient: 'factory', label: '工厂' },
  { recipient: 'process', label: '工艺' },
  { recipient: 'parts_planning', label: '部品计划' },
];

export function getRoleLabel(role: string): string {
  return APPROVAL_ROLES.find((r) => r.role === role)?.label ?? role;
}

export function getRecipientLabel(recipient: string): string {
  return NOTIFICATION_RECIPIENTS.find((r) => r.recipient === recipient)?.label ?? recipient;
}
