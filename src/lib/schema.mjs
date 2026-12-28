export const FLOORS = [
  { key: 'background', label: '背景' },
  { key: 'direction_task', label: '方向/任务' },
  { key: 'gap', label: '问题与前作缺口' },
  { key: 'solution', label: '解决思路' },
  { key: 'method', label: '具体方法' },
  { key: 'main_result', label: '主结果' },
  { key: 'ablation_analysis', label: '消融/分析结论' },
  { key: 'conditional_summary', label: '带条件总结' },
];

export const FLOOR_KEYS = FLOORS.map((floor) => floor.key);

export const READING_MODES = {
  single: { id: 'single', name: '单篇精读', en: 'SINGLE' },
  series: { id: 'series', name: '同方向串讲', en: 'SERIES' },
  radar: { id: 'radar', name: '雷达发现', en: 'RADAR' },
};

export const READING_STATUS = {
  full: { label: '完整精读', tone: 'ok' },
  partial: { label: '部分解读', tone: 'warn' },
  abstract_only: { label: '仅摘要', tone: 'warn' },
  materials_missing: { label: '材料不足', tone: 'missing' },
  failed: { label: '生成失败', tone: 'danger' },
};

export const SOURCE_STATUS = {
  success: { label: '成功', tone: 'ok' },
  failed: { label: '失败', tone: 'danger' },
  unconfigured: { label: '未配置', tone: 'neutral' },
};

export const ABLATION_STATUS = {
  reported: { label: '已报告', tone: 'ok', hint: '论文正文/附录给出了该实验或分析' },
  missing_material: { label: '材料缺失', tone: 'warn', hint: '现有材料不足以判断，不能当作“未报告”' },
  not_reported: { label: '未报告', tone: 'neutral', hint: '材料完整，但论文没有做/没有报告这个实验' },
  not_applicable: { label: '不适用', tone: 'neutral', hint: '组件在该设定下不存在，谈不上组件消融' },
};

export const INTEL_KIND = {
  progress: { label: '研究进展', tone: 'teal' },
  update: { label: '动态', tone: 'blue' },
  event: { label: '重大事件', tone: 'red' },
};

export const VERIFICATION = {
  corroborated: { label: '多来源交叉', tone: 'ok' },
  single_source: { label: '单来源', tone: 'warn' },
  unverified: { label: '未证实', tone: 'danger' },
};

export function floorLabel(key) {
  return FLOORS.find((floor) => floor.key === key)?.label || key;
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
