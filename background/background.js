/**
 * AI 多模型聚合助手 - 后台服务脚本 (Service Worker)
 * 
 * 功能：
 * 1. 监听来自 popup 的消息
 * 2. 为每个选中的 AI 平台打开新标签页
 * 3. 等待页面加载完成后注入内容脚本
 * 4. 发送问题内容到内容脚本
 */

// ============================================
// AI 平台配置
// ============================================
const AI_PLATFORMS = {
  chatgpt: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    // 备用URL
    alternativeUrls: ['https://chat.openai.com/']
  },
  gemini: {
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    alternativeUrls: []
  },
  claude: {
    name: 'Claude',
    url: 'https://claude.ai/new',
    alternativeUrls: []
  },
  grok: {
    name: 'Grok',
    url: 'https://grok.com/',
    // 备用 URL
    alternativeUrls: ['https://grok.x.ai/', 'https://x.com/i/grok']
  },
  perplexity: {
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    alternativeUrls: []
  },
  // 国内 AI 平台
  deepseek: {
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    alternativeUrls: []
  },
  kimi: {
    name: 'Kimi',
    url: 'https://www.kimi.com/',
    alternativeUrls: ['https://kimi.moonshot.cn/']
  },
  doubao: {
    name: '豆包',
    url: 'https://www.doubao.com/chat/',
    alternativeUrls: []
  },
  yuanbao: {
    name: '元宝',
    url: 'https://yuanbao.tencent.com/chat/',
    alternativeUrls: []
  }
};

// ============================================
// 消息监听器
// ============================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'sendToAI') {
    // 异步处理发送请求
    handleSendToAI(message.question, message.platforms)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    // 返回 true 表示异步响应
    return true;
  }
});

/**
 * 处理发送到AI平台的请求
 * @param {string} question - 用户问题
 * @param {string[]} platforms - 选中的平台列表
 * @returns {Promise<Object>} 发送结果
 */
async function handleSendToAI(question, platforms) {
  console.log('[AI聚合助手] 开始发送问题到平台:', platforms);
  
  const results = {};
  let openedCount = 0;
  
  // 并行打开所有平台
  const promises = platforms.map(async (platformId) => {
    try {
      const result = await openAndFillPlatform(platformId, question);
      results[platformId] = result;
      if (result.success) {
        openedCount++;
      }
    } catch (error) {
      console.error(`[AI聚合助手] ${platformId} 失败:`, error);
      results[platformId] = { success: false, error: error.message };
    }
  });
  
  await Promise.all(promises);
  
  return {
    success: openedCount > 0,
    openedCount,
    results
  };
}

/**
 * 打开平台并填充问题
 * @param {string} platformId - 平台ID
 * @param {string} question - 问题内容
 * @returns {Promise<Object>} 操作结果
 */
async function openAndFillPlatform(platformId, question) {
  const platform = AI_PLATFORMS[platformId];
  if (!platform) {
    throw new Error(`未知平台: ${platformId}`);
  }
  
  console.log(`[AI聚合助手] 打开 ${platform.name}...`);
  
  // 创建新标签页
  const tab = await chrome.tabs.create({
    url: platform.url,
    active: false // 不自动切换到新标签页
  });
  
  // 等待页面加载完成
  await waitForTabLoad(tab.id);
  
  // 额外等待一段时间，确保页面动态内容加载完成
  await sleep(2000);
  
  // 注入内容脚本并发送问题
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/content.js']
    });
    
    // 等待内容脚本初始化
    await sleep(500);
    
    // 发送问题到内容脚本
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'fillAndSend',
      question: question,
      platform: platformId
    });
    
    console.log(`[AI聚合助手] ${platform.name} 响应:`, response);
    
    return response || { success: true };
  } catch (error) {
    console.error(`[AI聚合助手] ${platform.name} 脚本执行失败:`, error);
    // 即使脚本执行失败，标签页已打开，返回部分成功
    return { success: true, warning: '页面已打开，请手动输入问题' };
  }
}

/**
 * 等待标签页加载完成
 * @param {number} tabId - 标签页ID
 * @returns {Promise<void>}
 */
function waitForTabLoad(tabId) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve(); // 超时后也继续，不阻塞
    }, 30000); // 30秒超时
    
    const listener = (updatedTabId, changeInfo) => {
      if (updatedTabId === tabId && changeInfo.status === 'complete') {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    
    chrome.tabs.onUpdated.addListener(listener);
  });
}

/**
 * 延时函数
 * @param {number} ms - 毫秒数
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// 扩展安装/更新事件
// ============================================
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[AI聚合助手] 扩展已安装');
    // 可以在这里打开欢迎页面
  } else if (details.reason === 'update') {
    console.log('[AI聚合助手] 扩展已更新到版本', chrome.runtime.getManifest().version);
  }
});
