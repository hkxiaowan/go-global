import { basename } from 'node:path';

const labels = new Map([
  ['01- HSBC香港汇丰银行开户攻略 2026.md', 'HSBC 香港汇丰银行开户流程'],
  ['BOCHK中银香港开户攻略.md', 'BOC Hong Kong 中银香港开户攻略'],
  ['DBS星展银行开户攻略.md', 'DBS 星展银行开户攻略'],
  ['盈透证券 IBKR 开户.md', 'IBKR 盈透证券开户'],
  ['盈立证券（香港）开户.md', '香港盈立证券开户'],
  ['盈立证券（新加坡）开户.md', '新加坡盈立证券开户'],
]);

export function sidebarLabel(id) {
  const filename = basename(id);
  return labels.get(filename) ?? filename.replace(/\.md$/i, '').replace(/^\d+\s*-\s*/, '');
}
