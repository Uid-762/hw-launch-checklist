<div align="center">
  <h1>Hardware Launch Checklist</h1>
  <p><strong>把板子发出去，别把意外发出去。</strong></p>
  <p>从需求到量产的 10 个阶段、94 条可交互检查项。</p>
  <p><a href="README.md">English</a></p>
</div>

![Hardware Launch Checklist 总览](assets/screenshot-overview.png)

## 为什么做这个

大多数硬件团队知道“设计评审应该做什么”，但清单往往躺在资深工程师脑子里、
过期的 Excel 里，或者没人打开的 40 页流程文档里。

这是一个真的能用的现场手册：

- **94 条具体检查**，每条都有失败原因和应提交的证据
- **10 个阶段闸门**，从需求、原理图、Layout 到认证和量产发布
- **按严重度加权**的发布就绪度，避免“改了位号”掩盖“没做安全评审”
- 本地保存进度和备注，支持 Markdown 导出、JSON 备份和打印
- 无账号、无后端、无统计、无构建步骤

![Hardware Launch Checklist 阶段评审](assets/screenshot-phase.png)

## 快速开始

```bash
python -m http.server 8080
```

打开 <http://localhost:8080>。也可以直接打开 `index.html`，但本地服务器下的
存储和剪贴板行为更可靠。

## 怎么用

1. 在左侧填写**项目名和版本**。
2. 点击 **Review open criticals**，先处理阻断发布的问题。
3. 按阶段逐项检查，给每一项附上备注或证据链接。
4. 只有确实不适用时才点 **N/A**。
5. 导出 Markdown，放进发布说明或 PR。
6. 打印报告，带到设计评审会上。

进度保存在浏览器 `localStorage`（`hw-launch-checklist:v1`），不会上传。

## 严重度

| 等级 | 权重 | 含义 |
|---|---:|---|
| Critical | 3 | 未关闭或未明确接受前，是发布阻断项 |
| Major | 2 | 量产前应关闭或完成风险接受 |
| Minor | 1 | 文档和工程卫生 |

**N/A** 不计入分数。任何一个未关闭的 Critical 都会让总状态保持 **NOT READY**。

分数是评审辅助，不是认证。100% 的清单也不能替代合格的工程师、测试实验室和适用标准。

## 导出

Markdown 报告包含：就绪度、各阶段进度、所有未关闭的 Critical 缺口及其证据要求、
完整清单（`[x]` / `[ ]` / `[-]`）、备注和证据链接。JSON 可重新导入。

## 定制

所有内容在 [`data/checks.js`](data/checks.js)。新增检查时请保持：

- **why** 说明失败模式，而不只是规则；
- **evidence** 指向评审者能检查的交付物；
- **severity** 要克制。全是 Critical，就等于没有 Critical。

```bash
npm test
```

## 部署

纯静态站点。GitHub Pages 选择 **GitHub Actions** 作为 source，仓库自带部署工作流。

## 注意

- 所有数据都在浏览器本地处理，不上传。
- 这不是合规证书，也不替代工程判断。
- 预设阶段和严重度是通用起点，请按产品、行业和市场调整。

## License

MIT，见 [LICENSE](LICENSE)。

