# LLM Mastery Loop

面向大模型算法岗候选人的宗师型闭环训练系统。它不是资料堆砌工具，而是通过学习卡、推导审查、三级追问、结构化诊断和回炉复测，持续逼近候选人的真实能力边界。

> 当前界面名称为 **Vibe LLM Job Prep**，开源项目名称为 **LLM Mastery Loop**。

## 核心闭环

```text
待学习 -> 复习中 -> 待自测 -> 面试中 -> 已掌握
                         |          |
                         +-- 诊断 ---+-> 回炉复习
```

`Mastered` 不能由用户手动设置。任务只有在完成 LaTeX 沉淀、通过 Level 3 追问、满足 Pass Criteria 且不存在严重硬伤后，才由状态引擎授予已掌握状态。

## 界面预览

### 高频备考纲要

按算法、理论和薄弱点组织训练任务，并统一管理学习、做题、代码手撕与笔记入口。

![高频备考纲要](docs/images/curriculum-checklist.png)

### 定制备考路线

根据备考周期、每日投入、算法基础和大模型基础生成个性化训练计划。

![定制备考路线](docs/images/custom-study-roadmap.png)

### AI 模拟面试

围绕概念、推导、工程边界和项目答辩进行分层追问，并将诊断结果回流到训练状态。

![AI 模拟面试](docs/images/mock-interview.png)

### 渐进式学习卡

学习卡从背景与直觉开始，逐步展开方法、推导、复杂度、边界条件和面试追问。

![两数之和算法学习卡](docs/images/algorithm-learning-card.png)

## 主要能力

- **渐进式学习卡**：算法、理论和项目任务使用不同的数据协议与渲染模板。
- **三级模拟面试**：依次覆盖概念解释、公式推导或机制差异、工程边界与 trade-off。
- **LaTeX 推导沙盒**：使用 KaTeX 渲染公式，并提供符号、假设、推导步骤和逻辑挑错。
- **结构化诊断**：记录四维评分、`levelReached`、`failedAt`、硬伤标签和回炉动作。
- **掌握证据引擎**：根据面试诊断、学习卡通过标准和笔记证据决定状态流转。
- **代码手撕训练**：覆盖 Self-Attention、RoPE、LayerNorm、KV Cache、LoRA、DPO、PPO 和 ReAct Loop 等主题。
- **考试资料生成**：按模块生成试卷、答案、LaTeX 源文件，并在本地环境编译 PDF。
- **本地知识库连接**：通过浏览器授权读取 Obsidian Vault，只索引用户选择的目录和文件。
- **可信来源绑定**：学习卡保留来源、可信等级、使用目的和待核验信息。

## 技术栈

- React 19、TypeScript、Vite、Tailwind CSS
- Express / Netlify Functions
- DeepSeek API（OpenAI-compatible SDK）
- KaTeX、MiniSearch、IndexedDB、LocalStorage
- XeLaTeX / latexmk（仅本地考试 PDF 编译）

## 本地运行

### 环境要求

- Node.js 22 或更高版本
- npm
- DeepSeek API Key
- 可选：XeLaTeX 和 latexmk，用于生成考试 PDF

### 安装

```powershell
git clone https://github.com/LHY-dlut/llm-mastery-loop.git
cd llm-mastery-loop
npm install
Copy-Item .env.example .env
```

编辑 `.env`：

```dotenv
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_MODEL=deepseek-v4-pro
DEEPSEEK_INTERACTION_MODEL=deepseek-v4-pro
DEEPSEEK_STUDY_MODEL=deepseek-v4-flash
```

启动开发服务器：

```powershell
npm run dev
```

访问 [http://127.0.0.1:3000](http://127.0.0.1:3000)。建议始终使用同一个域名；`localhost` 与 `127.0.0.1` 的浏览器存储相互独立。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器 |
| `npm run lint` | TypeScript 静态检查 |
| `npm run eval` | 运行状态机、检索、学习卡与考试包评测 |
| `npm run build` | 构建前端和本地 Node 服务 |
| `npm start` | 运行构建后的本地服务 |
| `npm run build:netlify` | 仅构建 Netlify 前端产物 |

## 数据与隐私

- 用户任务、笔记、训练计划和学习卡缓存主要保存在当前浏览器的 LocalStorage / IndexedDB。
- 项目目前不提供账号级云同步；换浏览器、换设备或换域名不会自动迁移数据。
- Obsidian Vault 默认只读，应用不会自行扫描未授权目录，也不会上传整个 Vault。
- 发送给 DeepSeek 的内容应限制为用户确认的检索片段。
- DeepSeek API Key 只应放在服务端 `.env` 或部署平台的环境变量中，严禁写入前端代码或提交到 Git。
- 请使用设置中的数据导出功能定期备份训练记录。

## Netlify 部署

仓库保留了 Netlify Functions 配置。云端运行时默认要求登录，至少需要配置：

```text
DEEPSEEK_API_KEY
APP_AUTH_USERNAME
APP_AUTH_PASSWORD_HASH
APP_AUTH_SESSION_SECRET
```

缺少认证配置时，云端 API 会拒绝访问。线上版本不支持服务器端 XeLaTeX 编译，且浏览器本地数据不会自动跨设备同步。

## 资料来源

内置知识块包含对论文、官方文档和社区资料的短篇整理，并保留原始链接与可信等级。第三方资料仍受各自许可证和使用条款约束，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 参与贡献

提交代码前请运行：

```powershell
npm run lint
npm run eval
npm run build
```

欢迎通过 Issue 报告可复现问题，或通过 Pull Request 提交范围清晰、带验证结果的改进。

## License

项目原创源代码采用 [MIT License](LICENSE)。引用或整理的第三方资料不因本仓库许可证而改变其原始授权方式。
