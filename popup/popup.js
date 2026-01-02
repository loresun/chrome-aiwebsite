/**
 * AI 多模型聚合助手 - 弹出窗口逻辑
 *
 * 功能：
 * 1. 收集用户输入的问题
 * 2. 获取用户选择的AI平台
 * 3. 通过 chrome.runtime 发送消息到 background.js
 * 4. 显示发送状态
 * 5. 保存用户偏好设置
 */

// ============================================
// DOM 元素引用
// ============================================
const questionInput = document.getElementById("question-input");
const charCount = document.getElementById("char-count");
const sendBtn = document.getElementById("send-btn");
const selectAllBtn = document.getElementById("select-all");
const selectNoneBtn = document.getElementById("select-none");
const statusSection = document.getElementById("status-section");
const statusMessage = document.getElementById("status-message");
const platformCheckboxes = document.querySelectorAll('input[name="platform"]');

// ============================================
// 初始化
// ============================================
document.addEventListener("DOMContentLoaded", () => {
  // 加载保存的设置
  loadSettings();

  // 绑定事件
  bindEvents();

  // 聚焦输入框
  questionInput.focus();
});

/**
 * 加载用户保存的设置
 */
async function loadSettings() {
  try {
    const result = await chrome.storage.local.get([
      "selectedPlatforms",
      "lastQuestion",
    ]);

    // 恢复平台选择
    if (result.selectedPlatforms) {
      platformCheckboxes.forEach((checkbox) => {
        checkbox.checked = result.selectedPlatforms.includes(checkbox.value);
      });
    }

    // 如果有上次的问题，可以选择恢复（可选功能）
    // if (result.lastQuestion) {
    //   questionInput.value = result.lastQuestion;
    //   updateCharCount();
    // }
  } catch (error) {
    console.error("加载设置失败:", error);
  }
}

/**
 * 保存用户设置
 */
async function saveSettings() {
  try {
    const selectedPlatforms = getSelectedPlatforms();
    await chrome.storage.local.set({ selectedPlatforms });
  } catch (error) {
    console.error("保存设置失败:", error);
  }
}

/**
 * 绑定所有事件监听器
 */
function bindEvents() {
  // 输入框字符计数
  questionInput.addEventListener("input", updateCharCount);

  // 发送按钮点击
  sendBtn.addEventListener("click", handleSend);

  // 全选/取消全选
  selectAllBtn.addEventListener("click", () => toggleAllPlatforms(true));
  selectNoneBtn.addEventListener("click", () => toggleAllPlatforms(false));

  // 平台选择变化时保存设置
  platformCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", saveSettings);
  });

  // 快捷键：Ctrl/Cmd + Enter 发送
  questionInput.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      handleSend();
    }
  });
}

/**
 * 更新字符计数
 */
function updateCharCount() {
  charCount.textContent = questionInput.value.length;
}

/**
 * 切换所有平台的选中状态
 * @param {boolean} checked - 是否选中
 */
function toggleAllPlatforms(checked) {
  platformCheckboxes.forEach((checkbox) => {
    checkbox.checked = checked;
  });
  saveSettings();
}

/**
 * 获取选中的平台列表
 * @returns {string[]} 选中的平台ID数组
 */
function getSelectedPlatforms() {
  const selected = [];
  platformCheckboxes.forEach((checkbox) => {
    if (checkbox.checked) {
      selected.push(checkbox.value);
    }
  });
  return selected;
}

/**
 * 处理发送按钮点击
 */
async function handleSend() {
  // 获取问题内容
  const question = questionInput.value.trim();

  // 验证输入
  if (!question) {
    showStatus("请输入您的问题", "error");
    questionInput.focus();
    return;
  }

  // 获取选中的平台
  const platforms = getSelectedPlatforms();

  if (platforms.length === 0) {
    showStatus("请至少选择一个AI平台", "error");
    return;
  }

  // 禁用发送按钮，显示加载状态
  setLoading(true);
  showStatus(`正在向 ${platforms.length} 个AI平台发送问题...`, "loading");

  try {
    // 发送消息到 background.js
    const response = await chrome.runtime.sendMessage({
      action: "sendToAI",
      question: question,
      platforms: platforms,
    });

    if (response.success) {
      showStatus(`✅ 已成功打开 ${response.openedCount} 个AI平台`, "success");

      // 更新各平台状态
      updatePlatformStatuses(response.results);

      // 保存问题历史（可选）
      // chrome.storage.local.set({ lastQuestion: question });
    } else {
      showStatus(`❌ 发送失败: ${response.error}`, "error");
    }
  } catch (error) {
    console.error("发送失败:", error);
    showStatus(`❌ 发送失败: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

/**
 * 设置加载状态
 * @param {boolean} loading - 是否加载中
 */
function setLoading(loading) {
  sendBtn.disabled = loading;
  if (loading) {
    sendBtn.innerHTML =
      '<span class="loading-spinner"></span><span class="btn-text">发送中...</span>';
  } else {
    sendBtn.innerHTML =
      '<span class="btn-icon">🚀</span><span class="btn-text">发送到所有AI</span>';
  }
}

/**
 * 显示状态消息
 * @param {string} message - 消息内容
 * @param {string} type - 消息类型: 'success' | 'error' | 'loading'
 */
function showStatus(message, type = "info") {
  statusSection.style.display = "block";
  statusMessage.textContent = message;
  statusMessage.className = "status-message fade-in";

  if (type === "success") {
    statusMessage.classList.add("success");
  } else if (type === "error") {
    statusMessage.classList.add("error");
  }

  // 成功消息3秒后自动隐藏
  if (type === "success") {
    setTimeout(() => {
      statusSection.style.display = "none";
    }, 3000);
  }
}

/**
 * 更新各平台的状态显示
 * @param {Object} results - 各平台发送结果
 */
function updatePlatformStatuses(results) {
  if (!results) return;

  Object.keys(results).forEach((platform) => {
    const statusEl = document.getElementById(`status-${platform}`);
    if (statusEl) {
      const result = results[platform];
      if (result.success) {
        statusEl.textContent = "已发送";
        statusEl.className = "platform-status success";
      } else {
        statusEl.textContent = "失败";
        statusEl.className = "platform-status error";
      }

      // 3秒后清除状态
      setTimeout(() => {
        statusEl.textContent = "";
        statusEl.className = "platform-status";
      }, 3000);
    }
  });
}
