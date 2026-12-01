// Canonical feedback ticket status labels matching backend/src/feedback-collections.ts.
// Kept in a standalone module so contract tests can assert 1:1 parity with Payload CMS.

export const FEEDBACK_STATUS_LABELS = {
  new: "已收到，待编辑核对",
  triaging: "处理中",
  "awaiting-review": "等待专业复核",
  resolved: "已处理",
  dismissed: "暂不调整（见说明）",
};

export const FEEDBACK_STATUSES = Object.keys(FEEDBACK_STATUS_LABELS);

export function feedbackStatusLabel(status) {
  return FEEDBACK_STATUS_LABELS[status] || "状态待确认";
}
