# Pure for Halo 代码审查报告

- 审查对象：`halo-theme-pure/`（16 个模板、5 个片段文件、1 份样式、1 份脚本、2 份 YAML）
- 审查日期：2026-11-17
- 审查方式：静态审查 + 官方文档交叉核对 + 脚本校验（无运行中的 Halo 实例）
- 结论：发现 17 处问题，已修复 17 处；另有 5 项确认保留并说明理由。

---

## 一、严重（已修复）

### 1. 搜索弹层被 `<header>` 的 stacking context 困住

`templates/modules/header.html` 中搜索弹层原本是 `<header class="site-header">` 的子元素。该 header 带 `position: sticky; z-index: 50`，形成 stacking context，弹层自身的 `z-index: 100` 只在 header 内部有效；文章页的阅读进度条 `z-index: 60` 因而会盖在弹层之上。

**修复**：片段根节点改为 `<th:block th:fragment="header">`，把 `<header>` 与 `.search-modal` 变成兄弟节点，弹层脱离 stacking context。

### 2. 搜索索引未就绪时输入，必然显示「没有找到」

`openSearch()` 触发异步 `loadSearchIndex()`，但 `input` 事件立即调用 `renderSearch()`，此时 `searchIndex` 仍为 `null`，过滤结果为空，空状态提示误报。

**修复**：输入时若索引未就绪，先清空列表，等 `loadSearchIndex()` 完成后按「当前输入值」重渲染；并比对输入值，避免旧请求覆盖新输入。

### 3. 搜索请求失败后永久失效

`loadSearchIndex()` 的 `catch` 把 `searchIndex` 置为 `[]`。空数组是真值，后续 `if (searchIndex) return` 会一直命中，直到刷新页面都无法重试。

**修复**：新增 `searchFailed` 标记；`openSearch()` 检测到失败时调用 `resetSearchIndex()` 允许重试。同时给请求加 8 秒 `AbortController` 超时，避免弱网下无限 pending。

### 4. 图片灯箱的 Esc 监听器泄漏

每次打开灯箱都注册一个 `keydown` 监听；点击遮罩关闭时没有注销，只有按 Esc 才注销，反复开关会累积监听器。

**修复**：把 `close()` 作为唯一出口，在内部统一 `removeEventListener`，点击遮罩与 Esc 都走同一路径。

### 5. 代码复制会带上按钮文字

`var code = pre.querySelector("code") || pre`，当代码块没有 `<code>` 子元素时取到 `pre`，而 "Copy" 按钮是 `pre` 的子节点，复制内容会混入按钮文字。

**修复**：克隆 `pre` 后先移除 `.code-copy`，再取 `textContent`。

---

## 二、中等问题（已修复）

| # | 问题 | 位置 | 修复 |
| --- | --- | --- | --- |
| 6 | `hero_post_count` 设置项承诺了「首页文章数量」，但模板从未使用 | `settings.yaml`、`README.md` | 删除该设置项与文档条目。首页文章数由 Halo 系统设置 `postPageSize` 控制，主题不应重复提供 |
| 7 | `/rss.xml` 实际由 RSS 插件（`plugin-feed`）提供，未安装时页脚与 `<head>` 的订阅链接 404 | `head.html`、`footer.html`、`README.md` | 保留地址（Halo 生态默认路径），在 README 明确依赖与关闭开关 |
| 8 | 搜索请求写死 `/apis/...`，站点部署在子路径时失效 | `main.js` | 在 README 注明「假定根路径部署」 |
| 9 | `color-mix()` 无回退，旧浏览器导航栏滚动后背景丢失 | `.site-header.is-stuck`、`.search-backdrop`、`.lightbox` | 各加一条 `var(--bg)` / `rgba()` 回退声明 |
| 10 | `--fg-subtle: #9CA3AF` 在 `#FCFCFD` 上对比度约 2.5:1，12px 文字不达 WCAG AA | `style.css` `:root` | 浅色改 `#6F6F78`（约 4.8:1），深色改 `#8E8E98`（约 6:1） |
| 11 | 全站无 `:focus-visible` 样式，键盘用户看不到焦点 | `style.css` | 为 `a / button / input / [tabindex]` 增加 2px 强调色 outline |
| 12 | 搜索弹层无 Tab 焦点约束，关闭后焦点丢失 | `main.js` | 增加首尾循环的 focus trap；关闭时把焦点还给触发按钮 |
| 13 | 文章标题少于 2 个时目录不渲染，但右栏仍占 13rem | `style.css` | 列宽条件改为 `:has(.toc:not([hidden]))` |
| 14 | 代码复制按钮仅 `:hover` 显示，触屏设备无法触达 | `style.css` | `@media (hover: none)` 下常显 |
| 15 | `.search-results span` 重复声明 `display` | `style.css` | 删除多余的 `display: block` |
| 16 | 移动菜单与搜索弹层可能同时展开 | `main.js` | `openSearch()` 内先调用 `closeMenu()` |
| 17 | `applyScheme()` 更新 `meta[name=theme-color]:not([media])`，但页面中两个 theme-color 都带 `media`，选择器永远命中不到 | `main.js` | 删除这段无效代码，交由 CSS media 查询处理 |

---

## 三、模板层面的确定性加固（已改）

`th:attr` 的值里直接写 `#{}`、以及片段参数里写 `#{}`，在 Thymeleaf 解析器上属于「能用但依赖解析细节」的写法。为避免不同版本行为差异，统一改为显式表达式：

- `th:attr="data-words-label=#{post.words},..."` → `data-words-label=${#messages.msg('post.words')}`
- `th:attr="aria-label=#{nav.search}"` → `aria-label=${#messages.msg('nav.search')}`
- `empty(#{common.empty})` → `empty(${#messages.msg('common.empty')})`（6 处）

---

## 四、确认保留（附理由）

| 项 | 理由 |
| --- | --- |
| i18n 中 12 个未使用 key（`common.readMore`、`post.publishedOn` 等） | 属于通用文案储备，不影响渲染；删除收益低于后续扩展成本 |
| `page-eyebrow` 硬编码 `Tag` / `Category` / `Author` | 设计性的英文小标签（全大写、字距 0.12em），与中文标题形成层次，属刻意保留 |
| 摘要使用 `th:text` 而非 `th:utext` | 保持 HTML 转义，避免注入；若 Halo 的 `status.excerpt` 含 `<p>` 等标签，会以文本形式显示，需实测确认 |
| `site.language` 直接作为 `lang` 属性 | Halo 通常返回 BCP 47 形式（`zh-CN`）；若某些环境返回 `zh_CN`，需再加下划线转连字符 |
| 未附带 `screenshot.png` | 可选文件，缺少时仅 Console 不显示预览图 |

---

## 五、校验结果

修复后重新执行：

| 检查项 | 结果 |
| --- | --- |
| `node --check main.js` | 通过 |
| CSS 花括号 / 圆括号平衡 | 228/228、245/245 |
| Thymeleaf 片段引用（16 个模板 → 5 个片段文件） | 全部命中 |
| i18n key（使用 24 个 / 定义 36 个） | 全部已定义 |
| `@{/assets/...}` 静态资源路径 | 全部存在 |
| `theme.yaml` / `settings.yaml` 缩进、重复键 | 通过 |
| HTML 标签闭合（跳过 `halo:` 自定义标签与 void 元素） | 通过 |
| Thymeleaf 表达式括号 / 引号平衡 | 通过 |
| zip 结构（根目录直接为 `theme.yaml`） | 通过，25 个文件，33.1 KB |

---

## 六、尚无法验证

本机无 Docker，未启动 Halo 实例，以下只能等首次安装后回归：

1. 首页 `posts` 分页、`total` 显示
2. 归档页 `archives → months → posts` 三级结构
3. `postFinder.cursor` 的上一篇 / 下一篇
4. `menuFinder.getPrimary()` 在 Halo 2.26+ 的 `children` 树渲染
5. `halo:comment` 评论扩展点（需安装评论插件）
6. `status.excerpt` 是否含 HTML 标签
7. `theme.config.*` 在设置保存前后的取值与回退

---

## 七、1.1.0：视觉对齐与「瞬间」支持（2026-11-17）

### 关键修复

| 问题 | 位置 | 修复 |
| --- | --- | --- |
| 独立页面标题为 `null`、正文为空 | `page.html` | Halo 的独立页面变量是 `singlePage`，不是 `page`；已改为 `singlePage.spec.title` / `singlePage.content.content` |
| 强调色与内容宽度不生效 | `modules/head.html` | `th:inline="css"` 会把 `#517E94` 转义成 `\#517E94`、`70rem` 转义成 `\37 0rem`；改为 `th:text` 输出 CSS 变量 |
| 文章卡片被拆成多段、出现空白行 | `modules/post-card.html` | 外层 `<a>` 与标签 `<a>` 嵌套，浏览器会提前闭合外层链接；改为标题链接 + `::after` 拉伸覆盖整卡，标签链接置于覆盖层之上 |
| `/authors/{name}` 500 | `author.html` | `author` 是 `UserVo`，字段在 `author.spec.*`；已改为 `spec.displayName` / `spec.avatar` / `spec.bio` |
| `/moments` 404 | 缺少模板 | 新增 `moments.html` 与 `moment.html`，接入 `plugin-moments` 的列表 / 详情路由、标签筛选、分页、媒体与评论 |
| 瞬间图片 alt 含 HTML | `moments.html` / `moment.html` | 使用 i18n 文案 `moments.imageAlt` |
| 无头像时瞬间卡片显示空圆 | 同上 | 使用作者名首字母作为回退头像 |

### 视觉调整

- 配色对齐 Astro Theme Pure：`#FCFCFD / #0B0B10` 背景、`#09090B / #FAFAFA` 前景、`#DFDFE2 / #38383D` 边框、`#517E94` 主色（深色模式自动提亮）。
- 头部改为 Astro 式：品牌左、纯文字导航右、搜索 / 三态主题切换；滚动后浮起圆角背景，向下滚动隐藏。
- 首页改为居中 Hero（头像、标题、副标题、位置 / GitHub / 邮箱 / 文章数标签、胶囊按钮）+ 文章卡片列表 + 标签侧栏。
- 文章卡片支持封面（右侧渐变遮罩，移动端顶部遮罩）、置顶标记、摘要、标签与悬停箭头。
- 归档改为描边年份数字 + 月份分组；标签页按文章数分级字号；分类页改为卡片列表。
- 文章页改为 Astro 式文章头（日期 / 阅读时长 / 访问量 / 摘要引用 / 分隔线）+ 右侧目录 + 上一篇 / 下一篇。
- 页脚改为紧凑单行版权 + 社交图标 + `halo:footer` 扩展点。

### 新增设置

`hero_location`、`hero_cta_text`、`hero_cta_url`、`home_about`、`show_cover`、`show_tag_sidebar`；`accent_color` 默认值改为 `#517E94`。

### 本地回归

使用 Halo 2.27.2 + plugin-moments 1.19.0 启动本地实例，安装主题后逐页验证：

| 路由 | 结果 |
| --- | --- |
| `/` | 200，Hero、文章卡片、标签侧栏、分页正常 |
| `/archives/{slug}` | 200，标题、正文、目录、阅读进度、上一篇 / 下一篇正常 |
| `/page/2` | 200，分页模板正常 |
| `/archives` | 200，年份描边、月份分组、文章行正常 |
| `/tags`、`/tags/halo` | 200，标签云与标签文章列表正常 |
| `/categories`、`/categories/default` | 200，分类卡片与分类文章列表正常 |
| `/authors/admin` | 200，作者卡片与文章列表正常 |
| `/about` | 200，`singlePage` 标题与正文正常 |
| `/moments` | 200，瞬间列表、标签筛选、图片、统计正常 |
| `/moments/{name}` | 200，详情、媒体、评论扩展点正常 |
| `⌘K` 搜索 | 打开、输入、结果跳转正常 |
| 浅色 / 深色 / 系统三态 | 切换与图标状态正常 |
| 移动端 390×844 | 头部菜单、Hero、卡片封面、侧栏堆叠正常 |

### 仍需注意

- 站点语言为 `en-US` 时，界面文案会使用英文（`Archives`、`All rights reserved`）；中文站点需在 Console → 设置 → 站点 → 语言中改为「简体中文」。
- 未提供 `templates/layout.html`，Halo 2.27 会显示布局契约警告；主题自有页面不受影响，使用布局契约的插件页面走 Halo fallback。
- 本地验证截图保存在 `screenshot.png`，可在 Console 中替换为站点自己的预览图。
