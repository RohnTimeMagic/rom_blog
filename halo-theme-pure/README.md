# Pure for Halo

把 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure) 的视觉语言适配到 **Halo 2.x** 的主题。

不是逐行移植：Astro 的组件、内容集合与构建期能力在 Halo 里没有对应物，因此这里按 Halo 的 Thymeleaf 模板体系重新实现，保留原主题的设计决策——居中 Hero、克制的边框与留白、卡片式文章列表、按年份归档、浅深双色，以及青灰色强调色。

## 特性

- 居中 Hero：头像、标题、副标题、位置 / GitHub / 邮箱 / 文章数标签、一言（Hitokoto）与胶囊按钮
- 首页 / Blog 分离：`/` 个人主页、`/blog` 完整文章列表；首页模块可开关
- 首页 About 区：支持 Markdown、简介行、更多链接，版式参考 Astro Pure
- 首页教育经历 / 技能模块：按行解析 `|` 字段，纯文本渲染
- 中英文切换：右上角按钮写入 `language` Cookie，服务端渲染中文 / 英文界面；支持独立英文导航菜单与首页英文内容
- Astro Pure 式文章列表与 Blog 卡片：可选封面、摘要、标签、渐隐封面；悬停时背景 / 文字过渡、箭头两段动画，整卡可点击
- 背景样式：简洁冷白 / 纸质纹理 / 网格纸，纸质底带纤维与细噪点，深色模式自动切换暗色纸面
- 背景特效：花瓣叶片 / 飘雪 Canvas 动效（冰蓝六角枝晶雪花，近大远小），可调密度，遵循「减少动态效果」并在标签页隐藏时暂停
- 标签颜色：同一标签全站同色，未设置颜色时按名称稳定哈希取色
- 左右箭头统一为 Astro Pure 式两段动画，支持键盘与减少动画
- 返回顶部按钮：显示滚动百分比，支持平滑滚动与减少动画
- 文章页：封面大图（带模糊背景）、前端目录（桌面端从封面顶部开始的右侧吸附、阅读进度条 + 激活高亮）、阅读进度条、更新时间、阅读量、字数、预计阅读时间、上一篇 / 下一篇（悬停时上浮，带相邻封面光晕与跟随鼠标的玻璃高光）
- 外链悬停卡片：悬停文章内外部链接时显示标题、描述、封面、favicon 与域名（依赖 `editor-hyperlink-card` 插件）
- 单篇评论开关：结合全局开关与 `post.spec.allowComment`
- 标签侧栏、按年份归档、浅 / 深 / 跟随系统三态切换；切换时新主题从按钮位置以圆形扩散揭示（View Transitions API，遵循「减少动态效果」）
- 正文字体可选霞鹜文楷（屏幕阅读版 LXGW WenKai Screen）与仓耳今楷（02 W05 粗字面）；默认从 npmmirror / jsDelivr 加载，也可自托管
- Mermaid 图表：文章正文和独立页面中的 ` ```mermaid ` / ` ```mmd ` 代码块按需加载并渲染成 SVG，跟随亮 / 暗主题重绘，失败时保留代码块，无需安装插件
- `⌘K` 本地搜索、图片灯箱、代码块一键复制
- **瞬间**：内置 `moments.html` / `moment.html`，安装 `plugin-moments` 后可用；支持列表 / 卡片墙两种布局，卡片墙可开关「卡片悬停浮起」效果；正文支持 Markdown（链接、引用、列表、代码等）
- 评论扩展点 `<halo:comment>`、页脚注入 `<halo:footer>`
- 覆盖首页、Blog、文章、独立页面、归档、标签、分类、作者、瞬间、404 / 500

## 安装

1. 将 `halo-theme-pure` 目录打包为 zip，压缩包内**直接**包含 `theme.yaml`（不要多一层文件夹）。
2. 进入 Halo Console → 主题 → 安装主题 → 上传 zip。
3. 启用主题，按需在「主题设置」中调整。
4. 从旧版本升级时，安装后在主题详情页点击「重载主题配置」，并强制刷新浏览器（`Ctrl/Cmd + Shift + R`）。

> `theme.yaml` 的 `metadata.name` 必须与主题目录名一致（`halo-theme-pure`），否则部分资源可能加载失败。

## 首页 / Blog 分离

1. 在 Console 创建独立页面，slug 填 `blog`（可在主题设置中修改）。
2. 页面模板选择「博客列表 / Blog」。
3. 发布后，`/blog` 即为完整文章列表；首页在 `auto` / `profile` 模式下会切换为个人主页。
4. 顶部菜单未配置时，会自动加入博客入口；配置菜单后请自行添加博客项。
5. 若希望保留 1.1.0 的首页样式，可在主题设置中把「首页布局」改为「经典布局」。

## 瞬间

「瞬间」由 Halo 的 [plugin-moments](https://github.com/halo-sigs/plugin-moments) 提供。主题已内置：

- `templates/moments.html`：`/moments` 列表，支持标签筛选与分页
- `templates/moment.html`：`/moments/{name}` 详情，支持图片 / 视频 / 音频、标签、点赞数与评论

主题设置 → **瞬间** → **瞬间列表布局** 可选「列表」或「卡片墙」：卡片墙在桌面三列、平板两列、手机单列，第一行显示最新三条；正文超过五行显示「显示全文」，时间显示为相对时间（30 天内）；滚动接近底部自动加载下一页（也可点「加载更多」，加载时显示旋转动画），无 JS 时回退分页。

安装插件后，在 Console 的「瞬间」菜单发布内容，并在「菜单」中把「瞬间」指向 `/moments` 即可。

列表与详情页的爱心可点赞：调用 Halo `trackers/upvote`，计数 +1，浏览器 `localStorage` 记住已赞状态（已赞后不可重复点击）。Halo 计数器不支持递减，所以点赞不可取消。

列表卡片的「查看」和评论数会打开页内 peek 弹窗（iframe + `?peek=` 可分享），支持关闭、新标签放大、浏览器前进 / 后退与移动端全屏；无 JS 时回退为普通链接。

## 站点语言与中英文切换

主题的界面文案通过 Halo 的 i18n 机制读取当前访问语言，优先级为：`?language=` > `language` Cookie > 登录用户语言 > 站点语言。

默认中文：在 **Console → 设置 → 站点 → 语言** 选择「简体中文」。右上角的 `EN / 中` 按钮可在中英文间切换（主题设置 → 导航可关闭），切换会写入 `language` Cookie；`<html lang>` 同步更新。

英文导航：在 Console 的「菜单」中克隆并翻译一份英文菜单，然后在 **主题设置 → 导航 → 英文导航菜单标识** 填写其标识（如 `primary-en`）。未配置或找不到时回退主菜单。

首页英文内容：**主题设置 → 首页（英文）** 可填写 Hero、About、教育经历、技能的英文版本；内容类字段留空时回退中文，标题与按钮类留空时使用英文默认文案。

文章 / 页面正文、站点标题、菜单项等属于站点内容，不会自动翻译。

## 设置项

| 分组 | 字段 | 说明 | 默认值 |
| --- | --- | --- | --- |
| 外观 | `color_scheme` | 跟随系统 / 浅色 / 深色 | `system` |
| 外观 | `accent_color` | 强调色 | `#517E94` |
| 外观 | `font_family` | 正文：系统无衬线 / 衬线 / 圆润 / 霞鹜文楷 / 仓耳今楷 | `system` |
| 外观 | `font_wenkai_url` | 霞鹜文楷样式表地址 | npmmirror |
| 外观 | `font_canger_url` | 仓耳今楷字体文件或样式表地址（TTF/OTF/WOFF/WOFF2 / `@font-face` CSS） | 空（默认 CDN） |
| 外观 | `content_width` | 内容宽度 64 / 70 / 76rem | `70rem` |
| 外观 | `radius` | 圆角大小 | `large` |
| 外观 | `background_style` | 背景样式：`default` / `paper` / `grid` | `paper` |
| 外观 | `background_effect` | 背景特效：`none` / `petals` / `snow` | `petals` |
| 外观 | `background_effect_density` | 特效密度：`low` / `medium` / `high` | `medium` |
| 外观 | `enable_animation` | 过渡动画开关 | `true` |
| 外观 | `show_back_to_top` | 显示返回顶部按钮 | `true` |
| 首页 | `show_hero` | 是否显示 Hero | `true` |
| 首页 | `hero_title` / `hero_subtitle` / `hero_avatar` / `hero_location` | Hero 内容 | 空 |
| 首页 | `hero_cta_text` / `hero_cta_url` | Hero 按钮文字与链接 | `浏览全部文章` / `/archives` |
| 首页 | `show_hitokoto` | 首页一言开关 | `true` |
| 首页 | `home_layout` | 首页布局：自动 / 分离 / 经典 | `auto` |
| 首页 | `blog_page_slug` | Blog 独立页面 slug | `blog` |
| 首页 | `show_home_about` / `home_about_title` / `home_about_tagline` / `home_about` / `home_about_more_text` / `home_about_more_url` | About 区内容 | 空 |
| 首页 | `show_home_posts` / `home_posts_count` / `home_posts_more_text` / `home_posts_more_url` | 最新文章 | `true` / `9` / 空 |
| 首页 | `show_home_education` / `home_education` | 教育经历 | `true` / 空 |
| 首页 | `show_home_skills` / `home_skills` | 技能 | `true` / 空 |
| 首页（英文） | `en_hero_title` / `en_hero_subtitle` / `en_hero_location` / `en_hero_cta_text` | 英文 Hero 内容 | 空 |
| 首页（英文） | `en_home_about_title` / `en_home_about_tagline` / `en_home_about` / `en_home_about_more_text` | 英文 About 区 | 空 |
| 首页（英文） | `en_home_posts_more_text` / `en_home_education` / `en_home_skills` | 英文更多文章、教育经历、技能 | 空 |
| 导航 | `show_language_toggle` / `menu_zh` / `menu_en` | 语言按钮与按语言选择菜单 | `true` / 空 |
| 文章 | `show_cover` | 列表 / Blog 卡片显示封面 | `true` |
| 文章 | `show_post_cover` | 文章详情页显示封面大图 | `true` |
| 文章 | `link_preview` | 外链悬停卡片开关 | `true` |
| 文章 | `link_preview_endpoint` | 外链元数据接口，`{url}` 为链接占位符 | 插件默认接口 |
| 文章 | `show_toc` / `show_progress` / `show_updated_time` / `show_visit` / `show_word_count` / `show_reading_time` / `show_prev_next` / `enable_comment` | 文章页开关 | `true` |
| 博客 | `blog_page_size` | Blog 页每页文章数 | `6` |
| 博客 | `blog_show_excerpt` / `blog_show_tags` | Blog 卡片摘要 / 标签 | `true` |
| 瞬间 | `layout` | 瞬间列表布局：列表 / 卡片墙（瀑布流） | `list` |
| 页脚 | `copyright` / `since_year` | 版权名称与起始年份 | 空 / `2024` |
| 页脚 | `icp_text` / `police_text` | 备案号 | 空 |
| 页脚 | `social_github` / `social_email` / `show_rss` / `show_powered_by` | 页脚入口 | 空 / `true` |
| 高级 | `show_tag_sidebar` | 标签侧栏（经典首页 / Blog 页） | `true` |
| 高级 | `search_size` | 本地搜索索引文章数 | `100` |
| 高级 | `custom_css` | 自定义 CSS，注入 head | 空 |

修改 `theme.yaml` 或 `settings.yaml` 后，需要在 Console 主题详情页点击「重载主题配置」才会生效。

## 第三方前端资源

- [marked](https://github.com/markedjs/marked)（MIT）：About 区 Markdown 解析
- [DOMPurify](https://github.com/cure53/DOMPurify)（Apache-2.0 / MPL-2.0）：About 区 HTML 清洗
- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai)（SIL OFL 1.1）：可选正文字体，通过 `font_wenkai_url` 加载
- 仓耳今楷（CangEr JinKai）：免费字体（以官方授权为准），默认从 jsDelivr 社区仓库加载 `仓耳今楷02-W04.ttf`；也可自托管 `@font-face` CSS 并填入 `font_canger_url`

以上资源均本地打包或按需加载，不依赖构建步骤；霞鹜文楷默认使用 npmmirror，可替换为 jsDelivr 或自托管地址。仓耳今楷默认使用 jsDelivr 社区 CDN（TTF 约 19MB），生产环境建议自托管 WOFF2；使用前请以仓耳官方授权为准。

## Astro 到 Halo 的映射

| Astro Theme Pure | 本主题的实现 |
| --- | --- |
| `src/pages/index.astro` | `templates/index.html` + `posts` 变量 |
| `src/pages/blog/[...page].astro` | `templates/page_blog.html` + `postFinder.list({ page, size })` |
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
    ├── page_blog.html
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
    │   ├── icon.html
    │   ├── tag.html
    │   ├── blog-card.html
    │   ├── post-card.html
    │   ├── pagination.html
    │   └── sidebar.html
    ├── error/
    │   ├── 404.html
    │   └── error.html
    └── assets/
        ├── css/style.css
        ├── js/main.js
        ├── vendor/marked.min.js
        ├── vendor/purify.min.js
        └── images/logo.svg
```

## 已知限制

- **搜索是前端实现**：一次性拉取 `search_size` 篇最近的标题与摘要做子串匹配，不分词、不检索正文；文章量大或需要全文检索时，建议改用 Halo 的搜索插件。
- **RSS 入口依赖插件**：页脚与 `<head>` 中的订阅地址指向 `/rss.xml`，该地址由 Halo 的 RSS 插件（`plugin-feed`）提供，未安装时链接会 404；可在主题设置中关闭「显示 RSS 入口」。
- **瞬间依赖插件**：`/moments` 由 `plugin-moments` 提供；未安装插件时该路由不存在，但不会影响其他页面。
- **外链悬停卡片依赖插件**：需要安装并启用 [editor-hyperlink-card](https://github.com/halo-sigs/plugin-editor-hyperlink-card)；未安装时卡片自动不显示。若使用自定义 `link_preview_endpoint`，接口需返回 `title` / `description` / `icon` / `image` / `url`。
- **目录、字数、阅读进度均由浏览器生成**，不影响 SEO，但关闭 JS 后不显示。
- **Mermaid 图表依赖前端异步加载 Mermaid**（仅含 mermaid 代码块的页面会请求 CDN）；离线或 CDN 不可用时回退为代码块。
- **未实现动态 OG 图**（Astro 版用 Satori 构建期生成）。
- **评论依赖插件**：需安装并启用评论插件，`halo:comment` 才会渲染内容；单篇文章可在编辑页关闭评论。
- **未提供 `templates/layout.html`**：Halo 2.27 的布局契约警告会出现，但主题自有页面不受影响；使用布局契约的插件页面会走 Halo 的 fallback 布局。
- `screenshot.png` 为本地验证时的截图，可在 Console 中替换为站点自己的预览图。

## 兼容性

- Halo `>= 2.27.0`（本地以 Halo 2.27.3 验证；按语言选菜单使用的 `menuFinder.getByNames` 为 2.27 新增）
- 模板引擎：Thymeleaf（`th:*` 语法），模板后缀 `.html`
- 无 Node.js 构建步骤，静态资源直接放在 `templates/assets/`

## 许可

Apache-2.0。视觉语言与设计灵感来自 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)（Apache-2.0），模板与样式为本次适配重新实现。
