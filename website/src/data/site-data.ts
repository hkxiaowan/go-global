import siteSettingsJson from './site-settings.json';
import homeContentJson from './home-content.json';
import shortLinksJson from './short-links.json';

export interface NavItemConfig {
  label: string;
  href: string;
  navKey?: 'home' | 'banking' | 'brokers' | 'transfers' | 'compliance' | 'tools' | 'blog' | 'guide';
}

export interface SiteSettings {
  brand: string;
  authorName: string;
  tagline: string;
  description: string;
  lastVerified: string;
  lastVerifiedLabel: string;
  gaMeasurementId?: string;
  googleSiteVerification?: string;
  logoUrl: string;
  faviconUrl: string;
  ogImageUrl: string;
  wechatId: string;
  wechatQrUrl: string;
  wechatChecklist: string[];
  navItems: NavItemConfig[];
  footerDisclaimer: string;
  copyright: string;
  showVideoSection: boolean;
}

export interface MatrixItem {
  articleSlug?: string;
  hidden?: boolean;
  feeType?: string;
  id: string;
  articleMatch: string;
  name: string;
  enName?: string;
  logo?: string;
  abbr?: string;
  brandColor?: string;
  badge: string;
  badgeAccent?: boolean;
  metricMain: string;
  metricSub: string;
  summary: string;
  statusText: string;
  statusActive?: boolean;
  tags: string[];
  modalTitle: string;
}

export interface ScenarioCard {
  kicker: string;
  title: string;
  description: string;
  ctaLabel: string;
  jumpTarget: string;
}

export interface FaqItem {
  hidden?: boolean;
  question: string;
  lead: string;
  detail: string;
  open?: boolean;
  action?:
    | { type: 'matrix'; tab: 'bank' | 'broker'; filter: string; label: string }
    | { type: 'wechat'; title: string; label: string }
    | { type: 'doc'; slug: string; label: string }
    | { type: 'topic'; slug: string; label: string };
}

export interface ChangelogItem {
  date: string;
  tag: string;
  accent?: boolean;
  text: string;
}

export interface ShortLinkItem {
  id: string;
  slug: string;
  label: string;
  targetUrl: string;
  category: string;
  note: string;
  updatedAt: string;
}

export const siteMeta = siteSettingsJson as SiteSettings;
export interface HomeEntry { title: string; target: string; hidden?: boolean; description?: string }
export const homeContent = {
  ...homeContentJson,
  actions: homeContentJson.actions as HomeEntry[],
  paths: homeContentJson.paths as HomeEntry[],
  guides: homeContentJson.guides as {title: string; items: HomeEntry[]}[],
};
export const bankFilters = homeContentJson.bankFilters;
export const brokerFilters = homeContentJson.brokerFilters;
export const bankMatrix = (homeContentJson.bankMatrix as MatrixItem[]).filter(item => !item.hidden);
export const brokerMatrix = (homeContentJson.brokerMatrix as MatrixItem[]).filter(item => !item.hidden);
export const scenarios = homeContentJson.scenarios as ScenarioCard[];
export const faqItems = (homeContentJson.faqItems as FaqItem[]).filter(item => !item.hidden);
export const changelogItems = homeContentJson.changelogItems as ChangelogItem[];
export const shortLinks = shortLinksJson as ShortLinkItem[];
