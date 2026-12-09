# 跨境小万 Astro 站

2026-11-25 恢复境外银行开户目录更名后的文章收录，并兼容 Obsidian 库内完整路径和同篇文章的图片文件名引用。Obsidian 继续维护仓库上一级的业务 Markdown 和原图。构建产物在 `dist/`。

## Starlight 主题预览

首页和文章页使用 Starlight 的 `StarlightPage` 布局。文章侧栏从业务集合生成，页内目录由正文标题生成。首页列表和文章 URL 沿用原结构。全文搜索由正式构建生成，通过预览服务使用。

```sh
npm run build
npm run preview -- --background --host 127.0.0.1 --port 4322
```

预览地址为 http://127.0.0.1:4322/go-global/ 。

## 本地运行

在 `website/` 运行，Node 版本以 `package.json` 为准。

```sh
npm ci
npm run dev -- --background --host 127.0.0.1 --port 4321
npm run build
npm run astro -- dev stop
```

首页为 http://127.0.0.1:4321/go-global/ 。新增文章可从首页或对应的文章 URL 预览。修改双链目标的文件名、发布状态或短地址后，可使用 `--force` 重启开发服务以刷新已有文章的解析缓存。正式构建会自动刷新缓存。

## 内容发布

- 集合读取四个现有业务目录。首页展示境外银行账户与美股投资账户。法规文章有独立页面，跨境汇款目录目前没有文章。
- README、AGENTS、隐藏目录及常见内部、归档和草稿命名会被排除。业务文档可用 `draft: true`、`private: true` 或 `publish: false` 排除。发布前检查正文和截图中是否含个人资料。
- 显示标题依次采用 frontmatter 的 `title`、正文一级标题、文件名。默认文章 URL 保留分类和文件的相对路径。可在 frontmatter 指定唯一的 `slug`，如 `hsbc-hong-kong`。
- Markdown 文章相对链接转换为 HTML 路由。Obsidian 双链优先查找同目录，再按完整路径或唯一文件名解析。锚点应与生成的 HTML 标题 ID 相符。指向排除文档或无法匹配的链接显示为文字。
- Markdown 相对路径及 Obsidian 图片嵌入可读取业务目录内的常用位图。Astro 为引用图片生成网页资源。Obsidian 块 ID、笔记嵌入和图片宽度参数暂未转换。
- 复星证券开户文引用的 `77aea4fcc0984dc29527ce388fe31b2e.jpg` 在当前仓库缺失，构建时保留文字提示。找回图片并放到业务目录的原位置后重新构建。存在同名图片时，用相对路径或仓库内完整路径消除歧义。

- 盈立新加坡开户文的 `images/08.png` 为邮件截图。OCR 命中邮箱样式，网页暂显示「图片暂不可用」。确认截图可公开或确认脱敏版本后再恢复引用。

## 部署

- [GitHub Pages 工作流](../.github/workflows/deploy-pages.yml)配置为在每次推送到 `main` 时安装依赖、生成静态站并发布，站点路径从 Pages 配置读取。2026-11-26 本地构建通过。当前私有仓库启用 Pages 时，GitHub 返回 HTTP 422，提示账户方案不支持。工作流尚未上线。
- Cloudflare Pages 已于 2026-11-26 上线，当前对外测试地址为 [跨境小万测试站](https://go-global-6eb.pages.dev/)。项目 `go-global` 连接私有仓库 `hkxiaowan/go-global`，生产分支为 `main`，自动部署已开启。从仓库根运行 `npm --prefix website ci && SITE_BASE=/ SITE_URL=https://go-global-6eb.pages.dev npm --prefix website run build`，发布 `website/dist`。生产首页、汇丰攻略、图片和搜索索引已通过 HTTP 验证。

2026-11-26 小万确认：GitHub 仓库已转为私有，当前账户方案下暂用 Cloudflare Pages。接下来持续更新内容，在测试站核对效果；等内容准备好、决定正式发布时，再将正式域名 `xiaowan.hk` 指向新站。

本地 iCloud 同步曾在 `dist/` 生成带数字后缀的冲突副本。需要核对发布包时，在 CI 的干净 checkout 构建，或用 `npm run build -- --outDir "$(mktemp -d)"` 产出到新目录。

## 首页改版预览

2026-12-02 本地首版采用个人出海手册风格。首页保留入口和摘要，四个专题直接读取原有文章集合，原首页长文迁往 `/guide/`。构建和站内入口已核验，等待小万看稿，尚未发布到 Cloudflare Pages。

2026-12-02 本地第二版在银行专题加入账户用途、开户前核对清单及按地区组织的攻略；首页页尾增加「联系小万」，指向现站联系页。构建通过，首页、银行专题和 7 篇开户攻略已通过本地 HTTP 核验，尚未发布。

2026-12-02 银行专题总览与开户攻略共用文档侧栏。侧栏的「境外银行账户」标题打开总览，旁边箭头展开或收起攻略。已在桌面与手机视口实际点击验证，并核验根路径和 `/go-global/` 子路径构建。变更仍在本地预览。
