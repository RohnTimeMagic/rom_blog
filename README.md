# Pure for Halo

> 把 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure) 的视觉语言适配到 **Halo 2.x** 的主题。

不是逐行移植。Astro 的组件、内容集合与构建期能力在 Halo 里没有对应物，因此本主题按 Halo 的 Thymeleaf 模板体系重新实现，保留原主题的设计决策：居中 Hero、克制的边框与留白、卡片式文章列表、按年份归档、浅深双色（切换时圆形扩散过渡），以及青灰色强调色。

## 预览

![Pure for Halo](halo-theme-pure/screenshot.png)

## 特性

- 居中 Hero：头像、标题、副标题、位置 / GitHub / 邮箱 / 文章数标签、一言与胶囊按钮
- 首页 / Blog 分离：`/` 个人主页、`/blog` 完整文章列表；首页模块可开关
- 首页 About、教育经历、技能模块，支持 Markdown 与中英文内容
- Astro Pure 式文章卡片：可选封面、摘要、标签、悬停过渡与整卡点击
- 背景样式：冷白 / 纸质纹理 / 网格纸；花瓣、冰蓝六角雪花 Canvas 特效，可调密度，雪花近大远小
- 文章页：封面大图、右侧目录、阅读进度、字数 / 阅读时间、上一篇 / 下一篇（液态玻璃光效）
- 外链悬停卡片：显示标题、描述、封面、favicon 与域名（依赖 `editor-hyperlink-card`）
- 瞬间：列表 / 卡片墙两种布局，支持标签筛选、点赞与 peek 弹窗；正文支持 Markdown 链接、引用、列表、代码等（依赖 `plugin-moments`）
- `⌘K` 本地搜索、图片灯箱、代码块一键复制
- Mermaid 图表按需加载，跟随亮 / 暗主题重绘
- 正文字体可选霞鹜文楷、仓耳今楷，支持自托管
- 中英文切换：界面文案、导航菜单与首页英文内容
- 覆盖首页、Blog、文章、独立页面、归档、标签、分类、作者、瞬间、404 / 500

完整特性与设置项说明见 [`halo-theme-pure/README.md`](halo-theme-pure/README.md)。

## 环境要求

- Halo `>= 2.27.0`（本地以 Halo 2.27.3 验证）
- 模板引擎：Thymeleaf，模板后缀 `.html`
- 无 Node.js 构建步骤，静态资源直接放在 `templates/assets/`

## 安装

1. 从 [Releases](https://github.com/RohnTimeMagic/rom_blog/releases) 下载最新的 `halo-theme-pure-<version>.zip`。
2. 进入 Halo Console → 主题 → 安装主题 → 上传 zip。
3. 启用主题，在「主题设置」中按需调整。

从旧版本升级时，安装后在主题详情页点击「重载主题配置」，并强制刷新浏览器（`Ctrl/Cmd + Shift + R`）。

> 也可以直接打包 `halo-theme-pure/` 目录：压缩包内必须**直接**包含 `theme.yaml`，不要多一层文件夹。`theme.yaml` 的 `metadata.name` 需与主题目录名 `halo-theme-pure` 一致。

## 可选插件

| 功能 | 插件 | 未安装时 |
| --- | --- | --- |
| 瞬间 | [`plugin-moments`](https://github.com/halo-sigs/plugin-moments) | `/moments` 路由不存在，其他页面正常 |
| 外链悬停卡片 | [`plugin-editor-hyperlink-card`](https://github.com/halo-sigs/plugin-editor-hyperlink-card) | 不显示卡片，不影响正文 |
| RSS | `plugin-feed` | `/rss.xml` 404，可在主题设置中关闭 RSS 入口 |
| 评论 | 任意 Halo 评论插件 | `halo:comment` 不渲染内容 |

## 文档

- [使用说明](docs/使用说明.md)：安装升级、首页 / Blog 布局、主题设置、瞬间、语言切换、常见问题
- [打包规范](docs/打包规范.md)：产物命名、包内结构、版本号同步、校验与发布流程
- [主题 README](halo-theme-pure/README.md)：完整特性、设置项表格、Astro → Halo 映射、已知限制

## 目录结构

```text
rom_blog/
├── halo-theme-pure/          # 主题源码
│   ├── theme.yaml
│   ├── settings.yaml
│   ├── i18n/
│   └── templates/
├── docs/
│   ├── 使用说明.md
│   └── 打包规范.md
└── README.md
```

## 本地开发

主题没有构建步骤。修改 `halo-theme-pure/templates/` 下的模板、`assets/css/style.css` 或 `assets/js/main.js` 后，在 Console 主题详情页点击「重载主题配置」，再强制刷新浏览器即可。

本地调试建议使用 Halo 2.27+ 实例。提交前请按 [`docs/打包规范.md`](docs/打包规范.md) 的检查清单执行模板、i18n、资源路径、YAML 与打包校验。

## 发布

版本号同时维护在 `halo-theme-pure/theme.yaml` 的 `spec.version` 与 Git tag 中。发布时：

1. 更新 `theme.yaml` 的版本号。
2. 按打包规范生成 `halo-theme-pure-<version>.zip`。
3. 打 tag 并推送，将 zip 作为 GitHub Release 附件上传。

## 致谢

- [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)：视觉语言与设计灵感（Apache-2.0）
- [Halo](https://halo.run)：博客系统与模板 API
- [marked](https://github.com/markedjs/marked)（MIT）、[DOMPurify](https://github.com/cure53/DOMPurify)（Apache-2.0 / MPL-2.0）
- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai)（SIL OFL 1.1）、仓耳今楷（以官方授权为准）

## 许可

[Apache-2.0](halo-theme-pure/LICENSE)
