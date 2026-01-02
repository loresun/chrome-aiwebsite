# AI 多模型聚合助手 - 规范文档索引

## 项目概述

Chrome 扩展，用于一键向多个 AI 平台（ChatGPT、Gemini、Claude、Grok、Perplexity）发送问题。

## 架构文档

### 核心模块

| 模块 | 文件 | 说明 |
|------|------|------|
| Manifest | `manifest.json` | Chrome 扩展配置，Manifest V3 |
| Popup UI | `popup/popup.html` | 用户界面 |
| Popup 样式 | `popup/popup.css` | 深色主题样式 |
| Popup 逻辑 | `popup/popup.js` | 用户交互处理 |
| 后台服务 | `background/background.js` | Service Worker，标签页管理 |
| 内容脚本 | `content/content.js` | 注入到 AI 网站，处理填充和发送 |

### 数据流

```
用户输入问题 → popup.js → chrome.runtime.sendMessage
                              ↓
                        background.js
                              ↓
                   打开各 AI 平台标签页
                              ↓
                   注入 content.js
                              ↓
                   填充输入框 + 点击发送
```

## 支持的 AI 平台

| 平台 | URL | 状态 |
|------|-----|------|
| ChatGPT | chatgpt.com | ✅ 支持 |
| Gemini | gemini.google.com | ✅ 支持 |
| Claude | claude.ai | ✅ 支持 |
| Grok | grok.x.ai | ✅ 支持 |
| Perplexity | perplexity.ai | ✅ 支持 |

## 权限说明

- `tabs`: 创建和管理标签页
- `activeTab`: 访问当前活动标签页
- `scripting`: 注入内容脚本
- `storage`: 保存用户偏好设置

## 后续迭代计划

1. [ ] 回答聚合显示
2. [ ] 问题历史记录
3. [ ] 快捷键支持
4. [ ] 自定义平台
5. [ ] 回答对比视图
