# 进度日志

## 会话：2026-12-27

### Drive 系列数据（封面 + 剧集标题）
- **状态：** complete
- 执行的操作：
  - 新增 `resources/Drive_Poster.webp`（TMDB 官方海报，2000×3000 JPG → ffmpeg 缩放 854×1280、libwebp quality 82，194 KB）
  - `series-covers.ts` 新增 `'假面骑士Drive': 'Drive_Poster.webp'`（匹配实际目录 `假面骑士drive`，大小写不敏感）
  - `episode-titles.ts` 新增 `'假面骑士Drive'` 全 48 话标题（TMDB 简体中文译名）+ 更新数据来源注释
  - 同步文档：README.md（标题库话数 / 封面路径修正为 `resources/`）、CODE_DOC.md（进度表/TITLES/COVERS/日期）、task_plan.md（阶段2/阶段6）、findings.md
  - 清理临时目录 `.tmp-drive/`
- 创建/修改的文件：
  - 新增：`resources/Drive_Poster.webp`
  - 修改：`src/shared/episode-titles.ts`, `src/shared/series-covers.ts`
  - 修改：`README.md`, `CODE_DOC.md`, `task_plan.md`, `findings.md`, `progress.md`

### Bug修复：系列卡片封面被裁切
- **状态：** complete
- 原因：卡片为固定高度 `h-56`（接近正方形），封面 `object-cover` 会被裁切；Drive 封面为 2:3（854×1280）比 W/时王的 3:4 更瘦长，上下裁切最严重
- 过程：先尝试"双层模糊背景 + object-contain 完整显示"，用户反馈还是竖版背景好、要和之前时王一样 → 改为竖版卡片方案
- 最终修复：
  - `SeriesList.tsx` 卡片 `h-56` → `aspect-[3/4]`，封面恢复单层 `object-cover` 铺满卡片背景
  - `resources/Drive_Poster.webp` 从 TMDB 原图（2000×3000）居中裁为 3:4（2000×2666 → 960×1280 WebP），与 W/时王/Ex-Aid 素材比例统一
- 同步文档：`CODE_DOC.md`（10.2 SeriesList 卡片渲染 + 开发进度表）
- 创建/修改的文件：`SeriesList.tsx`, `resources/Drive_Poster.webp`, `CODE_DOC.md`

### 待定
- Drive 剧场版/外传等非 TV 正片资源暂无标题数据（目前仅 TV 正片 1–48 话）

## 会话：2026-07-04

### 阶段 5：UI/UX 规范化
- **状态：** complete
- **开始时间：** 2026-07-04
- 执行的操作：
  - 创建 `src/renderer/src/components/Icons.tsx`（7 个 SVG 图标组件）
  - `tailwind.config.js` 添加 `spin-slow` 动画 + `hoverOnlyWhenSupported`
  - `main.css` 添加 `:focus-visible` 焦点环 + `@media (prefers-reduced-motion)`
  - HomePage: 📁→`<FolderOpen />` 🔍→`<Search />`
  - PlayerPage: 🎬→`<Film />`
  - SeriesPage: 📺→`<Tv />`
  - HistoryPage: 📺→`<Tv />`
  - VideoControls: 🔇🔉🔊→`<Volume />` + play/pause/skip/fullscreen aria-labels
  - DirectoryConfig: ✕→`<X />` ＋→`<Plus />` + close aria-label
  - SeriesList: cursor-pointer + 对比度修正（text-gray-500→text-gray-400）
  - TypeScript 编译 + Vite 构建验证通过
  - CODE_DOC.md 同步更新（新增 Icons.tsx 章节 + 全局样式更新 + 10 处 emoji 引用修正）

- 创建/修改的文件：
  - 新增：`src/renderer/src/components/Icons.tsx`
  - 修改：`tailwind.config.js`, `src/renderer/src/assets/main.css`
  - 修改：`HomePage.tsx`, `PlayerPage.tsx`, `SeriesPage.tsx`, `HistoryPage.tsx`
  - 修改：`VideoControls.tsx`, `DirectoryConfig.tsx`, `SeriesList.tsx`
  - 修改：`CODE_DOC.md`

### 系统清理
- **状态：** complete
- 执行的操作：
  - D: 盘清理：删除夸克网盘旧版本 (2.4G) + 微信旧版本 (1.1G zip) + 百度网盘更新缓存 (2.4G) + QQ音乐缓存 (1.5G) = 腾出 ~8G
  - D: 盘残留 pagefile.sys (16G) 已删 → 总计腾出 ~24G
  - 确认系统仅使用 C: 盘 pagefile.sys (19G)
  - 夸克网盘 HTTP/HTTPS 协议劫持诊断（`QuarkHTM` 注册到 HKCU URLAssociations）

### Skills 安装
- **状态：** complete
- 执行的操作：
  - 安装 `planning-with-files-zh`（用户目录）
  - 安装 `ui-ux-pro-max`（用户目录）
  - 安装 `superpowers`（官方市场）
  - 安装 `code-simplifier`（官方市场）
  - 克隆 `open-code-review`（阿里巴巴代码审查工具，包含 Claude Code skill）

### Git 配置
- **状态：** complete
- 执行的操作：
  - `git init` + `.gitignore` + 初始提交 (42 文件)
  - `git remote add origin https://github.com/ananzi1/kamenrider.git`
  - `git push -u origin master`

## 会话：2026-07-04（续）

### 全屏修复系列
- **状态：** complete
- 执行的操作：
  - Bug修复：全屏黑屏 — `sidebarVisible` 变量删除残留导致 ReferenceError
  - Bug修复：全屏切剧集不弹续播对话框 — 对话框不在 `.video-area` 内被全屏遮挡
  - 功能：全屏侧边栏按钮自动隐藏 — VideoControls 新增 `onShowChange` prop，按钮与进度条共用 3 秒计时器
  - 功能：鼠标自动隐藏 — `.video-area` 加 `cursor-none`，控件隐藏时光标同步消失
  - 创建/修改的文件：`PlayerPage.tsx`, `VideoControls.tsx`, `CODE_DOC.md`

### Ex-Aid 系列支持
- **状态：** complete
- 执行的操作：
  - 封面图片 `Ex-Aid_Poster.webp` → `series-covers.ts` 映射（key: `假面骑士ea`）
  - Scanner 新增 `extractBracketTitle()` — 自动从 `[字幕组][系列][集数][标题][分辨率]` 格式提取标题
  - 创建/修改的文件：`series-covers.ts`, `scanner.ts`, `CODE_DOC.md`

### 工具脚本
- **状态：** complete
- 执行的操作：
  - 桌面快捷方式 `kamenrider-dev.bat` — cd 到 f:\kamenrider 并 npm run dev

### 待定
- 时王剧集标题替换（DPG字幕组英文版）— 已获取 Wikipedia 全列表，待用户确认

### Git 推送
- **状态：** complete
- 提交 `2cf9bd4`：14 文件，+404/-29 → `git push origin master` 成功
- 仓库：https://github.com/ananzi1/kamenrider

## 测试结果
| 测试 | 输入 | 预期结果 | 实际结果 | 状态 |
|------|------|---------|---------|------|
| TypeScript 编译 | `npx tsc --noEmit` | 零错误 | 零错误 | ✅ |
| Vite 构建 | `npm run build` | main/preload/renderer 三包构建成功 | 12.41 kB / 1.01 kB / 321.59 kB | ✅ |
| Git fetch 连通 | `git fetch origin` | 成功获取 | origin/master, origin/main 分支可见 | ✅ |

## 错误日志
| 时间戳 | 错误 | 尝试次数 | 解决方案 |
|--------|------|---------|---------|
| 2026-07-04 | pwsh `$f` 变量被 bash 吃掉 | 2 | 改用 cmd.exe `attrib -s -h` 或 PowerShell script 文件 |
| 2026-07-04 | versions/9.9.29-47149 删除被微信占用 | 1 | 需关闭微信后重试（尚未处理） |
| 2026-07-04 | npx skills add 未选中 Claude Code | 2 | 空格选中 + 回车确认 |
| 2026-07-04 | Git safe.directory 错误 | 1 | `git config --global --add safe.directory` |

## 五问重启检查
| 问题 | 答案 |
|------|------|
| 我在哪里？ | 阶段 5 完成，后续在阶段 6 |
| 我要去哪里？ | 亮色模式 + 更多系列数据 + 播放列表 |
| 目标是什么？ | 功能完整的假面骑士本地视频播放器 |
| 我学到了什么？ | 见 findings.md |
| 我做了什么？ | UI/UX 规范化 + 系统清理 + Skills 安装 + Git 推送 |

---
*每个阶段完成后或遇到错误时更新此文件*
