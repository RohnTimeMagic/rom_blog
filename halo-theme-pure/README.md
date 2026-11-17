# Pure for Halo

把 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure) 的视觉语言适配到 **Halo 2.x** 的主题。

不是逐行移植：Astro 的组件、内容集合与构建期能力在 Halo 里没有对应物，因此这里按 Halo 的 Thymeleaf 模板体系重新实现，保留原主题的设计决策——居中 Hero、克制的边框与留白、卡片式文章列表、按年份归档、浅深双色，以及青灰色强调色。

## 特性

- 居中 Hero：头像、标题、副标题、位置 / GitHub / 邮箱 / 文章数标签与胶囊按钮
- Astro Pure 式文章列表：大卡片、可选封面、摘要、标签、悬停箭头
- 首页标签侧栏，文章列表与标签云并排
- 按年份归档：描边年份数字 + 月份分组
- 浅色 / 深色 / 跟随系统，三态切换，内联脚本防闪烁
- 强调色、内容宽度、圆角、正文字体均可在 Console 配置
- 文章页：前端生成目录、阅读进度条、字数与阅读时长、上一篇 / 下一篇
- 独立页面使用 Halo 的 `singlePage` 变量，正确渲染标题与正文
- `⌘K` 本地搜索（前端拉取公开 API 后过滤）
- 图片点击灯箱、代码块一键复制
- **瞬间**：内置 `moments.html` / `moment.html`，安装 `plugin-moments` 后 `/moments` 与 `/moments/{name}` 可用
- 评论扩展点 `<halo:comment>`、页脚注入 `<halo:footer>`
- 覆盖首页、文章、独立页面、归档、标签集合 / 归档、分类集合 / 归档、作者归档、瞬间列表 / 详情、404 / 500

## 安装

1. 将 `halo-theme-pure` 目录打包为 zip，压缩包内**直接**包含 `theme.yaml`（不要多一层文件夹）。
2. 进入 Halo Console → 主题 → 安装主题 → 上传 zip。
3. 启用主题，按需在「主题设置」中调整。
4. 如果从旧版本升级，安装后在主题详情页点击「重载主题配置」，并强制刷新浏览器（`Ctrl/Cmd + Shift + R`）以加载新的 CSS。

> `theme.yaml` 的 `metadata.name` 必须与主题目录名一致（`halo-theme-pure`），否则部分资源可能加载失败。

## 瞬间

「瞬间」由 Halo 的 [plugin-moments](https://github.com/halo-sigs/plugin-moments) 提供。主题已内置：

- `templates/moments.html`：`/moments` 列表，支持标签筛选与分页
- `templates/moment.html`：`/moments/{name}` 详情，支持图片 / 视频 / 音频、标签、点赞数与评论

安装插件后，在 Console 的「瞬间」菜单发布内容，并在「菜单」中把「瞬间」指向 `/moments` 即可。

## 站点语言

主题的界面文案通过 Halo 的 i18n 机制读取站点语言。中文站点请在 **Console → 设置 → 站点 → 语言** 中选择「简体中文」；否则会出现导航为中文、归档 / 页脚为英文的混排（例如 `Archives`、`All rights reserved`）。

## 设置项

| 分组 | 字段 | 说明 | 默认值 |
| --- | --- | --- | --- |
| 外观 | `color_scheme` | 跟随系统 / 浅色 / 深色 | `system` |
| 外观 | `accent_color` | 强调色 | `#517E94` |
| 外观 | `font_family` | 正文：系统无衬线 / 衬线 / 圆润 | `system` |
| 外观 | `content_width` | 内容宽度 64 / 70 / 76rem | `70rem` |
| 外观 | `radius` | 圆角大小 | `large` |
| 外观 | `enable_animation` | 过渡动画开关 | `true` |
| 首页 | `show_hero` | 是否显示 Hero | `true` |
| 首页 | `hero_title` / `hero_subtitle` | 留空回退站点标题与副标题 | 空 |
| 首页 | `hero_avatar` | 头像 URL，留空回退站点图标 | 空 |
| 首页 | `hero_location` | 位置标签 | 空 |
| 首页 | `hero_cta_text` / `hero_cta_url` | Hero 按钮文字与链接 | `浏览全部文章` / `/archives` |
| 首页 | `home_about` | Hero 与文章列表之间的「关于」段落 | 空 |
| 文章 | `show_cover` | 列表卡片显示封面 | `true` |
| 文章 | `show_toc` / `show_progress` / `show_reading_time` | 目录、进度、字数 | `true` |
| 文章 | `show_visit` / `show_prev_next` / `enable_comment` | 访问量、上下篇、评论 | `true` |
| 页脚 | `copyright` / `since_year` | 版权名称与起始年份 | 空 / `2024` |
| 页脚 | `icp_text` / `police_text` | 备案号 | 空 |
| 页脚 | `social_github` / `social_email` / `show_rss` | 社交入口 | 空 / `true` |
| 高级 | `show_tag_sidebar` | 首页显示标签侧栏 | `true` |
| 高级 | `search_size` | 本地搜索索引文章数 | `100` |
| 高级 | `custom_css` | 自定义 CSS，注入 head | 空 |

修改 `theme.yaml` 或 `settings.yaml` 后，需要在 Console 主题详情页点击「重载主题配置」才会生效。

## Astro 到 Halo 的映射

| Astro Theme Pure | 本主题的实现 |
| --- | --- |
| `src/pages/index.astro` | `templates/index.html` + `posts` 变量 |
| `src/pages/blog/[...page].astro` | 首页文章列表 + 标签侧栏 |
| `src/pages/[...slug].astro` | `templates/post.html` + `post` 变量 |
| Content Collections（Markdown/MDX） | Halo 文章与独立页面，`post.content.content` 渲染 |
| `src/components/*.astro` | Thymeleaf fragment：`th:fragment` / `th:replace` |
| UnoCSS + CSS 变量 | 手写 CSS + CSS 变量，无构建步骤 |
| Pagefind 静态索引 | 前端 `fetch` 公开 API 后本地过滤 |
| Satori 动态 OG 图 | 未实现，交给 Halo 或插件 |
| medium-zoom | 自实现轻量 lightbox |
| RSS / sitemap | 使用 Halo 内置 `/rss.xml` 与 sitemap |
| 深色模式脚本 | `modules/head.html` 内联脚本 + `localStorage` |

## 目录结构

```text
halo-theme-pure/
├── theme.yaml
├── settings.yaml
├── i18n/
│   ├── default.properties
│   └── zh_CN.properties
└── templates/
    ├── index.html
    ├── post.html
    ├── page.html
    ├── archives.html
    ├── tags.html
    ├── tag.html
    ├── categories.html
    ├── category.html
    ├── author.html
    ├── moments.html
    ├── moment.html
    ├── modules/
    │   ├── head.html
    │   ├── header.html
    │   ├── footer.html
    │   ├── post-card.html
    │   ├── pagination.html
    │   └── sidebar.html
    ├── error/
    │   ├── 404.html
    │   └── error.html
    └── assets/
        ├── css/style.css
        ├── js/main.js
        └── images/logo.svg
```

## 已知限制

- **搜索是前端实现**：一次性拉取 `search_size` 篇最近的标题与摘要做子串匹配，不分词、不检索正文；请求地址为 `/apis/api.content.halo.run/v1alpha1/posts`，假定站点部署在根路径。文章量大或需要全文检索时，建议改用 Halo 的搜索插件。
- **RSS 入口依赖插件**：页脚与 `<head>` 中的订阅地址指向 `/rss.xml`，该地址由 Halo 的 RSS 插件（`plugin-feed`）提供，未安装时链接会 404；可在主题设置中关闭「显示 RSS 入口」。
- **瞬间依赖插件**：`/moments` 由 `plugin-moments` 提供；未安装插件时该路由不存在，但不会影响其他页面。
- **目录、字数、阅读进度均由浏览器生成**，不影响 SEO，但关闭 JS 后不显示。
- **未实现动态 OG 图**（Astro 版用 Satori 构建期生成）。
- **评论依赖插件**：需安装并启用评论插件，`halo:comment` 才会渲染内容。
- **未提供 `templates/layout.html`**：Halo 2.27 的布局契约警告会出现，但主题自有页面不受影响；使用布局契约的插件页面会走 Halo 的 fallback 布局。
- `screenshot.png` 为本地验证时的截图，可在 Console 中替换为站点自己的预览图。

## 兼容性

- Halo `>= 2.20.0`（本地以 Halo 2.27.2 + plugin-moments 1.19.0 验证）
- 模板引擎：Thymeleaf（`th:*` 语法），模板后缀 `.html`
- 无 Node.js 构建步骤，静态资源直接放在 `templates/assets/`

## 许可

Apache-2.0。视觉语言与设计灵感来自 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)（Apache-2.0），模板与样式为本次适配重新实现。
