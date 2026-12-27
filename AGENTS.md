# AGENTS.md

本文件为 AI Agent 与项目维护者提供 `github-tools` 仓库的常用操作指引，以及记录 **kuma の 成长记录** 关键事件的标准规范。

## 项目概览

- **技术栈**：Vue 3 + Vue Router 4（Hash 路由）+ Vue CLI 5 + ESLint。
- **部署方式**：推送至 `main` 分支后，由 `.github/workflows/deploy.yml` 构建并发布到 `gh-pages` 分支，生产环境 `publicPath` 为 `/github-tools/`。
- **常用命令**：
  - `npm run serve`：启动本地开发服务器。
  - `npm run build`：生成生产构建产物到 `dist/`。
  - `npm run lint`：执行 ESLint 检查。
  - `npm test`：使用 Node 内置测试运行器执行 `tests/*.test.js`。
- **共享 GitHub 同步能力**：`Bookmarks.vue`、`ToolCommands.vue` 与 `KumaGrowth.vue` 均复用 `src/utils/githubConfigStorage.js`、`src/utils/githubContents.js` 与 `src/utils/githubRepository.js`。

> 注意：`tests/tool-commands-content.test.js` 存在一项历史遗留断言失败（与 `public/data/tool-commands.md` 中新增内容有关），修改其他模块时不要顺手改动无关文件。

---

## 记录 kuma 的关键事件指引

「kuma の 成长记录」页面路由为 `#/kuma`（组件：`src/views/KumaGrowth.vue`），所有记录由单一 JSON 文件驱动，支持在网页端内联编辑并通过 GitHub Contents API 写回仓库，也支持由 Agent 直接修改仓库文件。

### 1. 文件位置

- **成长数据文件**：`src/data/kuma-growth.json`
- **逻辑与推导工具**：`src/utils/kumaGrowth.js`
- **配图目录**：`public/images/kuma/`（引用时写相对路径 `images/kuma/文件名.jpg`，不要写死 `/github-tools/` 前缀，页面会通过 `process.env.BASE_URL` 自动拼接）
- **单元测试**：`tests/kuma-growth.test.js`

### 2. 数据 Schema（`src/data/kuma-growth.json`）

顶层包含 `profile` 与 `events`：

- `profile`：档案基础信息（`name`, `title`, `nameMeaning`, `breed`, `gender`, `birthdayApprox`, `adoptionDate`, `avatar`）。除非用户明确要求更新，否则保持不动。
- `events`：事件数组，建议按日期升序排列，每个事件包含以下字段：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 全局唯一 ID，推荐格式 `YYYY-MM-DD-ascii-slug`（同一天多条确保不重复） |
| `date` | `string` | 是 | 日期，严格使用 `YYYY-MM-DD`（例如 `2026-12-27`） |
| `time` | `string` | 否 | 时间，使用 24 小时制 `HH:mm`（例如 `14:00`），未知时留空 `""` |
| `category` | `string` | 是 | 枚举值：`milestone` / `vaccine` / `deworming` / `medical` / `weight` / `daily` |
| `title` | `string` | 是 | 简短清晰的事件标题 |
| `detail` | `string` | 否 | 具体过程、医院、药品、反应或当时小细节 |
| `weightKg` | `number \| null` | 否 | 体重（单位 kg，范围 `0 < x <= 30`），未称重时填 `null` |
| `photo` | `string` | 否 | 相对 `public/` 的路径（如 `images/kuma/2027-01-checkup.jpg`）或 `https://` 外链，无图填 `""` |
| `tags` | `string[]` | 否 | 去重后的简短标签数组 |

### 3. `category` 枚举说明

| `category` | 页面显示 | 适用场景 |
| --- | --- | --- |
| `milestone` | 里程碑 | 到家、第一次呼噜、学会用新猫砂盆、满半岁/一周岁等 |
| `vaccine` | 疫苗 | 猫三联、狂犬疫苗及后续年加强 |
| `deworming` | 驱虫 | 体内驱虫、体外驱虫、内外同驱滴剂 |
| `medical` | 体检就医 | 体检、耳道/皮肤检查、绝育手术、生病就诊 |
| `weight` | 体重 | 专门记录称重数据（其他事件也可附带 `weightKg`） |
| `daily` | 日常趣事 | 换牙、新玩具、睡姿、日常行为变化 |

### 4. 健康看板自动推导关键词约定

`src/utils/kumaGrowth.js` 中的 `computeCareSummary` 会扫描每条事件的 `title`、`detail` 和 `tags` 来实时更新页面顶部「健康与照护进度」看板，因此写入相关事件时请保留对应关键词：

- **猫三联疫苗**：包含 `猫三联` 或 `三联`（满 3 针后自动显示 `3/3 已完成` 并按最后一针 +12 个月推算年加强）。
- **狂犬疫苗**：包含 `狂犬`。
- **体内驱虫**：包含 `体内驱虫`（自动按最近一次 +3 个月推算下次提醒）。
- **体外驱虫**：包含 `体外驱虫`（自动按最近一次 +1 个月推算下次提醒）。
- **绝育计划**：包含 `绝育`（未记录时自动按 `birthdayApprox` 推算 6 到 8 月龄窗口）。
- **体重轨迹**：任意事件只要 `weightKg` 为正数，都会自动纳入「最新体重」和体重变化条形图（≥ 2 条时显示）。

> 若一次使用了“内外同驱”滴剂，建议在 `detail` 或 `tags` 中同时写上 `体内驱虫` 和 `体外驱虫`，以便两项状态同步更新。

### 5. 标准操作步骤

1. **解析用户提供的信息**：提取日期、时间（如有）、分类、标题、详情、体重（如有）、标签和配图；不要编造用户未提供的日期、时间、医院或体重。
2. **可选处理配图**：若用户附带了照片，先检查并裁掉多余黑边/截图边框，保存到 `public/images/kuma/`（推荐命名 `YYYY-MM-DD-slug.jpg`），在事件中填 `"photo": "images/kuma/YYYY-MM-DD-slug.jpg"`。
3. **更新 `src/data/kuma-growth.json`**：按日期升序追加或修改对应条目，保持 2 空格缩进与末尾换行（与 `serializeKumaData` 输出一致）。
4. **验证**：
   - 运行 `node --test tests/kuma-growth.test.js`
   - 若涉及页面或图片改动，再运行 `npm run lint` 与 `npm run build` 确认无报错。

### 6. 示例事件 JSON

**疫苗或驱虫记录**

```json
{
  "id": "2027-01-15-rabies-vaccine",
  "date": "2027-01-15",
  "time": "10:30",
  "category": "vaccine",
  "title": "接种狂犬疫苗",
  "detail": "前往深圳免费狂犬病免疫委托点完成接种，回家后精神食欲正常。",
  "weightKg": 2.15,
  "photo": "",
  "tags": [
    "狂犬",
    "疫苗"
  ]
}
```

**称重与日常照片记录**

```json
{
  "id": "2027-02-20-half-year-weight",
  "date": "2027-02-20",
  "time": "",
  "category": "weight",
  "title": "满 6 个月称重纪念",
  "detail": "半岁啦，胃口很好，晚上睡前逗猫棒玩得非常投入。",
  "weightKg": 2.8,
  "photo": "images/kuma/2027-02-20-half-year.jpg",
  "tags": [
    "半岁",
    "称重"
  ]
}
```
