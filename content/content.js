/**
 * AI 多模型聚合助手 - 内容脚本
 * 
 * 功能：
 * 1. 注入到各 AI 平台网页
 * 2. 根据平台自动识别输入框
 * 3. 填充问题文本
 * 4. 触发发送
 * 
 * 支持的平台：
 * - ChatGPT (chatgpt.com / chat.openai.com)
 * - Gemini (gemini.google.com)
 * - Claude (claude.ai)
 * - Grok (grok.x.ai / x.com/i/grok)
 * - Perplexity (perplexity.ai)
 */

// 防止重复注入
if (window.__AI_AGGREGATOR_INJECTED__) {
  console.log('[AI聚合助手] 内容脚本已注入，跳过');
} else {
  window.__AI_AGGREGATOR_INJECTED__ = true;
  
  console.log('[AI聚合助手] 内容脚本已加载');
  
  // ============================================
  // 平台配置 - 选择器和操作策略
  // ============================================
  const PLATFORM_CONFIG = {
    chatgpt: {
      // ChatGPT 输入框选择器
      inputSelectors: [
        '#prompt-textarea',
        'textarea[data-id="root"]',
        'div[contenteditable="true"][data-placeholder]',
        'textarea[placeholder*="Message"]',
        'textarea[placeholder*="消息"]'
      ],
      // 发送按钮选择器
      sendButtonSelectors: [
        'button[data-testid="send-button"]',
        'button[aria-label="Send prompt"]',
        'button[aria-label="发送提示"]',
        'form button[type="submit"]'
      ],
      // 输入方式: 'value' | 'innerText' | 'contenteditable'
      inputMethod: 'auto'
    },
    
    gemini: {
      inputSelectors: [
        '.ql-editor',
        'div[contenteditable="true"]',
        'textarea[aria-label*="prompt"]',
        'div.input-area textarea',
        'rich-textarea div[contenteditable]',
        'textarea'
      ],
      sendButtonSelectors: [
        'button[aria-label*="Send"]',
        'button[aria-label*="发送"]',
        'button[mattooltip*="Send"]',
        '.send-button',
        'button.send-btn'
      ],
      inputMethod: 'auto'
    },
    
    claude: {
      // Claude 输入框 - 基于用户提供的最新DOM结构
      inputSelectors: [
        'div[data-testid="chat-input"]',
        'div.tiptap.ProseMirror[contenteditable="true"]',
        'div[enterkeyhint="enter"][contenteditable="true"]',
        'div[aria-label="Write your prompt to Claude"]',
        'div.ProseMirror'
      ],
      // 发送按钮 - 寻找带有上箭头SVG的按钮
      sendButtonSelectors: [
        'button[aria-label="Send message"]',
        'button.Button_claude__c_hZy',
        'div[data-state="closed"] button[aria-label="Send message"]',
        'button[type="button"][aria-label*="Send"]'
      ],
      inputMethod: 'contenteditable'
    },
    
    grok: {
      // Grok 输入框 - 基于用户提供的最新DOM结构 (grok.com)
      inputSelectors: [
        'div.tiptap.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"].ProseMirror',
        'div[data-lexical-editor="true"]',
        'textarea',
        'div[contenteditable="true"]'
      ],
      // 发送按钮 - 语音模式按钮旁边的提交按钮
      sendButtonSelectors: [
        'button[type="submit"][aria-label="提交"]',
        'button[type="submit"][aria-label="Submit"]',
        'button[aria-label="提交"]',
        'button[type="submit"]'
      ],
      inputMethod: 'contenteditable'
    },
    
    perplexity: {
      // Perplexity 使用 Lexical 富文本编辑器
      inputSelectors: [
        '#ask-input',
        'div#ask-input[contenteditable="true"]',
        'div[data-lexical-editor="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea[placeholder*="Ask"]'
      ],
      // Perplexity 没有明显的发送按钮，使用 Enter 键发送
      sendButtonSelectors: [],
      // 使用 Lexical 编辑器专用填充方法
      inputMethod: 'lexical',
      // 强制使用 Enter 键发送
      useEnterToSend: true
    },
    
    // ============================================
    // 国内 AI 平台
    // ============================================
    
    deepseek: {
      // DeepSeek 输入框 - 基于用户提供的DOM结构
      inputSelectors: [
        'textarea._27c9245',
        'textarea.d96f2d2a',
        'textarea[placeholder*="DeepSeek"]',
        'textarea[placeholder*="发送"]',
        'textarea'
      ],
      // 发送按钮 - 带上箭头图标的按钮
      sendButtonSelectors: [
        'div._7436101[role="button"]',
        'div.ds-icon-button[role="button"]:not([aria-disabled="true"])',
        'div[role="button"]:has(svg path[d*="M8.3125"])'
      ],
      inputMethod: 'value'
    },
    
    kimi: {
      // Kimi 输入框 - 使用 Lexical 编辑器
      inputSelectors: [
        'div.chat-input-editor[contenteditable="true"]',
        'div[data-lexical-editor="true"][contenteditable="true"]',
        'div[contenteditable="true"]'
      ],
      // 发送按钮
      sendButtonSelectors: [
        'div.send-button-container:not(.disabled) div.send-button',
        'div.send-button',
        'div[class*="send-button"]'
      ],
      inputMethod: 'lexical'
    },
    
    doubao: {
      // 豆包输入框 - 使用 textarea
      inputSelectors: [
        'textarea[data-testid="chat_input_input"]',
        'textarea.semi-input-textarea',
        'textarea[placeholder*="发消息"]',
        'textarea'
      ],
      // 发送按钮
      sendButtonSelectors: [
        'button#flow-end-msg-send',
        'button[data-testid="chat_input_send_button"]',
        'button[data-dbx-name="button"]:has(svg)'
      ],
      inputMethod: 'value'
    },
    
    yuanbao: {
      // 元宝（腾讯）输入框 - 使用 Quill 编辑器
      inputSelectors: [
        'div.ql-editor[contenteditable="true"]',
        'div.chat-input-editor[contenteditable="true"]',
        'div[contenteditable="true"]'
      ],
      // 发送按钮
      sendButtonSelectors: [
        'a#yuanbao-send-btn',
        'a[class*="send-btn"]',
        'a.style__send-btn___RwTm5'
      ],
      inputMethod: 'contenteditable'
    }
  };
  
  // ============================================
  // 消息监听器
  // ============================================
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'fillAndSend') {
      console.log('[AI聚合助手] 收到填充请求:', message.platform);
      
      // 异步执行填充和发送
      fillAndSend(message.question, message.platform)
        .then(result => {
          console.log('[AI聚合助手] 填充结果:', result);
          sendResponse(result);
        })
        .catch(error => {
          console.error('[AI聚合助手] 填充失败:', error);
          sendResponse({ success: false, error: error.message });
        });
      
      return true; // 异步响应
    }
  });
  
  /**
   * 填充问题并发送
   * @param {string} question - 问题内容
   * @param {string} platformId - 平台ID
   * @returns {Promise<Object>} 操作结果
   */
  async function fillAndSend(question, platformId) {
    // 自动检测平台
    const detectedPlatform = platformId || detectPlatform();
    console.log('[AI聚合助手] 当前平台:', detectedPlatform);
    
    const config = PLATFORM_CONFIG[detectedPlatform];
    if (!config) {
      throw new Error(`不支持的平台: ${detectedPlatform}`);
    }
    
    // 等待页面元素加载
    await waitForElement(config.inputSelectors);
    
    // 查找输入框
    const inputElement = findElement(config.inputSelectors);
    if (!inputElement) {
      throw new Error('未找到输入框');
    }
    
    console.log('[AI聚合助手] 找到输入框:', inputElement);
    
    // 填充内容
    await fillInput(inputElement, question, config.inputMethod);
    
    // 等待较长时间，让 UI 响应并启用发送按钮
    // 某些平台（如 Grok）需要检测输入内容后才会启用按钮
    await sleep(1000);
    
    // 如果配置指定使用 Enter 键发送（如 Perplexity）
    if (config.useEnterToSend) {
      console.log('[AI聚合助手] 使用 Enter 键发送');
      simulateEnter(inputElement);
      return { success: true, message: '已填充并使用 Enter 发送' };
    }
    
    // 查找发送按钮
    let sendButton = config.sendButtonSelectors.length > 0 
      ? findElement(config.sendButtonSelectors) 
      : null;
    
    // 如果按钮存在但是 disabled，等待它变为可用
    if (sendButton && sendButton.disabled) {
      console.log('[AI聚合助手] 发送按钮当前 disabled，等待启用...');
      sendButton = await waitForButtonEnabled(config.sendButtonSelectors, 5000);
    }
    
    if (sendButton && !sendButton.disabled) {
      console.log('[AI聚合助手] 找到可用的发送按钮:', sendButton);
      
      // 再等待一小段时间确保稳定
      await sleep(200);
      
      // 点击发送（只使用一种方式，避免重复发送）
      clickButton(sendButton);
      
      return { success: true, message: '已填充并发送' };
    } else {
      // 按钮不可用或不存在，尝试通过按 Enter 发送
      console.log('[AI聚合助手] 发送按钮不可用或未找到，尝试按 Enter 发送');
      simulateEnter(inputElement);
      
      return { success: true, message: '已填充，尝试通过 Enter 发送' };
    }
  }
  
  /**
   * 检测当前平台
   * @returns {string} 平台ID
   */
  function detectPlatform() {
    const hostname = window.location.hostname;
    
    if (hostname.includes('chatgpt.com') || hostname.includes('chat.openai.com')) {
      return 'chatgpt';
    } else if (hostname.includes('gemini.google.com')) {
      return 'gemini';
    } else if (hostname.includes('claude.ai')) {
      return 'claude';
    } else if (hostname.includes('grok.com') || hostname.includes('grok.x.ai') || (hostname.includes('x.com') && window.location.pathname.includes('grok'))) {
      return 'grok';
    } else if (hostname.includes('perplexity.ai')) {
      return 'perplexity';
    } else if (hostname.includes('deepseek.com')) {
      return 'deepseek';
    } else if (hostname.includes('kimi.com') || hostname.includes('kimi.moonshot.cn')) {
      return 'kimi';
    } else if (hostname.includes('doubao.com')) {
      return 'doubao';
    } else if (hostname.includes('yuanbao.tencent.com')) {
      return 'yuanbao';
    }
    
    return 'unknown';
  }
  
  /**
   * 查找元素（尝试多个选择器）
   * @param {string[]} selectors - 选择器数组
   * @returns {Element|null} 找到的元素
   */
  function findElement(selectors) {
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element && isVisible(element)) {
          return element;
        }
      } catch (e) {
        // 选择器可能无效，继续尝试下一个
      }
    }
    return null;
  }
  
  /**
   * 检查元素是否可见
   * @param {Element} element - 元素
   * @returns {boolean}
   */
  function isVisible(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return rect.width > 0 && 
           rect.height > 0 && 
           style.visibility !== 'hidden' && 
           style.display !== 'none';
  }
  
  /**
   * 等待元素出现
   * @param {string[]} selectors - 选择器数组
   * @param {number} timeout - 超时时间（毫秒）
   * @returns {Promise<Element>}
   */
  function waitForElement(selectors, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const check = () => {
        const element = findElement(selectors);
        if (element) {
          resolve(element);
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          reject(new Error('等待输入框超时'));
          return;
        }
        
        setTimeout(check, 200);
      };
      
      check();
    });
  }
  
  /**
   * 等待按钮变为可用（非 disabled）
   * @param {string[]} selectors - 选择器数组
   * @param {number} timeout - 超时时间（毫秒）
   * @returns {Promise<Element|null>} 可用的按钮元素，或超时返回 null
   */
  function waitForButtonEnabled(selectors, timeout = 5000) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      
      const check = () => {
        const button = findElement(selectors);
        // 按钮存在且不是 disabled
        if (button && !button.disabled) {
          console.log('[AI聚合助手] 发送按钮已启用');
          resolve(button);
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          console.log('[AI聚合助手] 等待按钮启用超时');
          resolve(null); // 超时返回 null，不抛出错误
          return;
        }
        
        setTimeout(check, 200);
      };
      
      check();
    });
  }
  
  /**
   * 填充输入框内容
   * @param {Element} element - 输入元素
   * @param {string} text - 要填充的文本
   * @param {string} method - 填充方法
   */
  async function fillInput(element, text, method = 'auto') {
    // 聚焦元素
    element.focus();
    await sleep(100);
    
    // 清空现有内容
    clearInput(element);
    await sleep(100);
    
    // 检测是否是 Lexical 编辑器
    const isLexical = element.dataset && element.dataset.lexicalEditor === 'true';
    
    // 根据元素类型选择填充方法
    if (method === 'auto') {
      if (isLexical) {
        method = 'lexical';
      } else if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        method = 'value';
      } else if (element.contentEditable === 'true') {
        method = 'contenteditable';
      } else {
        method = 'value';
      }
    }
    
    console.log('[AI聚合助手] 使用填充方法:', method, '是否Lexical:', isLexical);
    
    if (method === 'lexical') {
      // Lexical 编辑器特殊处理（如 Perplexity）
      await fillLexicalEditor(element, text);
    } else if (method === 'contenteditable') {
      // 对于普通 contenteditable 元素
      element.innerHTML = '';
      element.textContent = text;
      
      // 触发输入事件
      triggerInputEvents(element);
      
      // 有些网站需要设置 data 属性
      if (element.dataset) {
        element.dataset.value = text;
      }
    } else {
      // 对于 textarea 和 input
      // 使用 native 方式设置值
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype,
        'value'
      )?.set;
      
      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(element, text);
      } else {
        element.value = text;
      }
      
      // 触发输入事件
      triggerInputEvents(element);
    }
    
    // 确保光标在末尾
    moveCursorToEnd(element);
  }
  
  /**
   * 填充 Lexical 编辑器
   * Lexical 是 Facebook 开发的富文本编辑器，需要特殊处理
   * @param {Element} element - Lexical 编辑器元素
   * @param {string} text - 要填充的文本
   */
  async function fillLexicalEditor(element, text) {
    // 确保元素聚焦
    element.focus();
    await sleep(50);
    
    // 选择所有内容
    document.execCommand('selectAll', false, null);
    await sleep(50);
    
    // 删除选中内容
    document.execCommand('delete', false, null);
    await sleep(50);
    
    // 使用 execCommand 插入新内容（只用一种方式，避免重复）
    document.execCommand('insertText', false, text);
    
    await sleep(100);
    
    // 触发各种事件确保 Lexical 更新状态
    triggerInputEvents(element);
    
    // 设置 data-value 属性
    if (element.dataset) {
      element.dataset.value = text;
    }
    
    console.log('[AI聚合助手] Lexical 编辑器填充完成');
  }
  
  /**
   * 清空输入框
   * @param {Element} element - 输入元素
   */
  function clearInput(element) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
      element.value = '';
    } else {
      element.innerHTML = '';
      element.textContent = '';
    }
    triggerInputEvents(element);
  }
  
  /**
   * 触发输入相关事件
   * @param {Element} element - 元素
   */
  function triggerInputEvents(element) {
    // 触发各种输入事件，确保框架能检测到变化
    const events = ['input', 'change', 'keyup', 'keydown'];
    
    events.forEach(eventType => {
      const event = new Event(eventType, { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
    });
    
    // React 特殊处理
    const inputEvent = new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: element.value || element.textContent
    });
    element.dispatchEvent(inputEvent);
  }
  
  /**
   * 移动光标到末尾
   * @param {Element} element - 元素
   */
  function moveCursorToEnd(element) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
      element.selectionStart = element.selectionEnd = element.value.length;
    } else if (element.contentEditable === 'true') {
      const range = document.createRange();
      const selection = window.getSelection();
      range.selectNodeContents(element);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  
  /**
   * 点击按钮
   * @param {Element} button - 按钮元素
   */
  function clickButton(button) {
    // 确保按钮可见
    button.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // 只使用一种方式点击，避免重复触发
    // 优先使用原生 click() 方法
    try {
      button.click();
      console.log('[AI聚合助手] 已点击发送按钮');
    } catch (e) {
      // 如果 click() 失败，使用 MouseEvent
      console.log('[AI聚合助手] 原生 click 失败，使用 MouseEvent');
      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
      });
      button.dispatchEvent(clickEvent);
    }
  }
  
  /**
   * 模拟按 Enter 键
   * @param {Element} element - 元素
   */
  function simulateEnter(element) {
    // 确保元素聚焦
    element.focus();
    
    // 创建 KeyboardEvent 配置
    const keyEventInit = {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true,
      cancelable: true,
      composed: true
    };
    
    // 发送 keydown 事件
    const keydownEvent = new KeyboardEvent('keydown', keyEventInit);
    element.dispatchEvent(keydownEvent);
    
    // 发送 keypress 事件（某些框架需要）
    const keypressEvent = new KeyboardEvent('keypress', keyEventInit);
    element.dispatchEvent(keypressEvent);
    
    // 发送 keyup 事件
    const keyUpEvent = new KeyboardEvent('keyup', keyEventInit);
    element.dispatchEvent(keyUpEvent);
    
    console.log('[AI聚合助手] 已模拟 Enter 键');
    
    // 尝试查找并提交父级表单
    const form = element.closest('form');
    if (form) {
      console.log('[AI聚合助手] 找到父级表单，尝试提交');
      try {
        // 先触发 submit 事件
        const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(submitEvent);
        
        // 如果表单有提交按钮，点击它
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn && !submitBtn.disabled) {
          submitBtn.click();
        }
      } catch (e) {
        console.log('[AI聚合助手] 表单提交失败:', e);
      }
    }
  }
  
  /**
   * 延时函数
   * @param {number} ms - 毫秒数
   * @returns {Promise<void>}
   */
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
