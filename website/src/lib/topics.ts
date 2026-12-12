import { categories, siteURL } from './publishing.mjs';

const summaries = [
  { slug: 'banking', title: '境外银行账户', summary: '先弄清账户能做什么，再比较不同地区的选择和开户材料。' },
  { slug: 'brokers', title: '港美股券商账户', summary: '按开户地区找攻略，了解申请条件和所需证明。' },
  { slug: 'transfers', title: '跨境汇款', summary: '了解传统 SWIFT、跨境支付通和同银行集团汇款。' },
  { slug: 'compliance', title: '跨境合规', summary: '了解购汇用途、外汇限制和 CRS 账户信息交换。' },
  { slug: 'tools', title: '出海工具', summary: '查看海外应用下载、账户设置与礼品卡兑换指南。' },
];

export const topics = [categories[0], categories[1], categories[3], categories[2], categories[4]].map((category, index) => {
  const topic = summaries[index];
  return { ...category, ...topic, href: siteURL(import.meta.env.BASE_URL, 'topics/' + topic.slug + '/') };
});
