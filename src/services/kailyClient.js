import { CopilotPlatform } from '@kaily-ai/chat-sdk';
import { debugCustomUi, findCustomHtml } from '../utils/customComponents.js';

const KAILY_TOKEN = import.meta.env.VITE_KAILY_TOKEN?.trim();
const KAILY_ENVIRONMENT = import.meta.env.VITE_KAILY_ENVIRONMENT || 'production';
const KAILY_SURFACE_CLIENT = import.meta.env.VITE_KAILY_SURFACE_CLIENT || 'web';

let botPromise;
let activeExchange = null;

export function hasKailyConfig() {
  return Boolean(KAILY_TOKEN);
}

function getCurrentPath() {
  if (typeof window === 'undefined') {
    return '/';
  }

  return `${window.location.pathname}${window.location.search}`;
}

function isDevMode() {
  return Boolean(import.meta.env?.DEV);
}

function maskToken(value) {
  const token = String(value || '');

  if (token.length <= 8) {
    return token ? `${token.slice(0, 2)}...` : '';
  }

  return `${token.slice(0, 4)}...${token.slice(-4)}`;
}

function logKailyDebug(label, value) {
  if (isDevMode()) {
    console.log(label, value);
  }
}

function mergeStreamingContent(currentContent, nextContent) {
  if (!nextContent) {
    return currentContent;
  }

  if (!currentContent || nextContent.startsWith(currentContent)) {
    return nextContent;
  }

  return `${currentContent}${nextContent}`;
}

function parseJsonText(text) {
  const trimmed = String(text || '').trim();

  if (!trimmed || !/^[{[]/.test(trimmed)) {
    return null;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

function extractCustomComponents(value) {
  return findCustomHtml(value);
}

function looksLikeHtml(value) {
  return typeof value === 'string' && /<([a-z][\w:-]*|!doctype|!--|\/[a-z])/i.test(value);
}

function contentFromValue(value) {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    const parsed = parseJsonText(value);

    if (parsed && findCustomHtml(parsed)) {
      return '';
    }

    return value;
  }

  if (typeof value === 'object') {
    if (findCustomHtml(value)) {
      return '';
    }

    return value.content || value.text || value.message || '';
  }

  return '';
}

function splitTextMessages(content, extra = {}) {
  return String(content || '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({
      role: 'assistant',
      content: part,
      ...extra,
    }));
}

function withCustomFields(message, customHtml) {
  if (!customHtml) {
    return message;
  }

  return {
    ...message,
    content: '',
    customComponents: customHtml,
    customHtml,
    _agent_custom_components: customHtml,
  };
}

function normalizeMessagesFromData(data) {
  if (!data) {
    return [];
  }

  if (Array.isArray(data.messages)) {
    const results = data.messages
      .flatMap((message) => {
        const customHtml = extractCustomComponents(message);
        const content = customHtml ? '' : contentFromValue(message);
        const baseMessage = {
          role: message.type === 'user' ? 'user' : 'assistant',
          content,
          customComponents: customHtml,
          customHtml,
          _agent_custom_components: customHtml,
          controls: message.controls || [],
          timestamp: message.timestamp,
        };

        if (customHtml) {
          debugCustomUi('customHtml found in message list item', {
            keys: Object.keys(message || {}),
          });
          logKailyDebug('[KAILY NORMALIZED MESSAGE]', baseMessage);
          return [withCustomFields(baseMessage, customHtml)];
        }

        const textMessages = splitTextMessages(content, baseMessage);
        textMessages.forEach((normalizedMessage) => {
          logKailyDebug('[KAILY NORMALIZED MESSAGE]', normalizedMessage);
        });

        return textMessages;
      })
      .filter((message) => message.content || message.customComponents || message.customHtml);

    const hasCustomUi = results.some((m) => m.customHtml || m.customComponents);
    if (!hasCustomUi) {
      const rootCustomHtml =
        data._agent_custom_components ||
        data.agent_custom_components ||
        data.customHtml ||
        data.customComponents ||
        data.custom_components;
      if (rootCustomHtml && typeof rootCustomHtml === 'string') {
        debugCustomUi('customHtml found at root level of response data', { keys: Object.keys(data) });
        const normalizedMessage = withCustomFields({ role: 'assistant', content: '' }, rootCustomHtml);
        logKailyDebug('[KAILY NORMALIZED MESSAGE]', normalizedMessage);
        return [normalizedMessage];
      }
    }

    return results;
  }

  const customHtml = extractCustomComponents(data);
  const content = contentFromValue(data);

  if (customHtml) {
    debugCustomUi('customHtml found in response data', {
      keys: typeof data === 'object' ? Object.keys(data || {}) : typeof data,
    });
    const normalizedMessage = withCustomFields(
      {
        role: 'assistant',
        content: '',
      },
      customHtml
    );

    logKailyDebug('[KAILY NORMALIZED MESSAGE]', normalizedMessage);

    return [normalizedMessage];
  }

  debugCustomUi('no customHtml found in response data', {
    keys: typeof data === 'object' ? Object.keys(data || {}) : typeof data,
  });

  const textMessages = splitTextMessages(content);
  textMessages.forEach((message) => {
    logKailyDebug('[KAILY NORMALIZED MESSAGE]', message);
  });

  return textMessages;
}

async function getKailyBot() {
  if (!KAILY_TOKEN) {
    throw new Error('Missing VITE_KAILY_TOKEN.');
  }

  if (!botPromise) {
    const copilot = CopilotPlatform.getInstance({
      environment: KAILY_ENVIRONMENT,
      surfaceClient: KAILY_SURFACE_CLIENT,
    });

    botPromise = copilot.createBotInstance(KAILY_TOKEN);
  }

  return botPromise;
}

export async function sendKailyMessage(text, options = {}) {
  const bot = await getKailyBot();

  if (activeExchange) {
    throw new Error('Another Kaily message is already in progress.');
  }

  return new Promise((resolve, reject) => {
    logKailyDebug('[KAILY LOCAL CONFIG]', {
      environment: KAILY_ENVIRONMENT,
      surfaceClient: KAILY_SURFACE_CLIENT,
      token: maskToken(KAILY_TOKEN),
      path: getCurrentPath(),
    });

    const exchange = {
      activeThreadId: options.threadId,
      streamedContent: '',
      isSettled: false,
      timeoutId: undefined,
      finish(payload) {
        if (exchange.isSettled) {
          return;
        }

        window.clearTimeout(exchange.timeoutId);
        exchange.isSettled = true;

        if (activeExchange === exchange) {
          activeExchange = null;
        }

        resolve(payload);
      },
      fail(error) {
        if (exchange.isSettled) {
          return;
        }

        window.clearTimeout(exchange.timeoutId);
        exchange.isSettled = true;

        if (activeExchange === exchange) {
          activeExchange = null;
        }

        reject(error);
      },
    };

    activeExchange = exchange;

    const listeners = {
      deltaListener: (response) => {
        logKailyDebug('[KAILY STREAM CHUNK]', response);
        logKailyDebug('[KAILY CUSTOM HTML FOUND]', Boolean(findCustomHtml(response)));
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        exchange.streamedContent = mergeStreamingContent(
          exchange.streamedContent,
          response.data?.content || ''
        );
        options.onDelta?.(exchange.streamedContent, response);
      },
      replyListener: (response) => {
        logKailyDebug('[KAILY RAW RESPONSE]', response);
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        const messages = normalizeMessagesFromData(response.data);
        let hasCustomComponents = messages.some((message) => message.customComponents || message.customHtml);

        let finalMessages = messages;
        if (!hasCustomComponents) {
          const responseCustomHtml = findCustomHtml(response);
          logKailyDebug('[KAILY CUSTOM HTML FOUND IN FULL RESPONSE]', Boolean(responseCustomHtml));
          if (responseCustomHtml) {
            debugCustomUi('customHtml found in full reply response (fallback)', {
              keys: typeof response === 'object' ? Object.keys(response || {}) : typeof response,
            });
            finalMessages = [withCustomFields({ role: 'assistant', content: '' }, responseCustomHtml)];
            hasCustomComponents = true;
          }
        }

        const content =
          finalMessages.map((message) => message.content).filter(Boolean).join('\n\n') ||
          (hasCustomComponents ? '' : exchange.streamedContent);

        exchange.finish({
          content,
          messages: finalMessages.length
            ? finalMessages
            : splitTextMessages(exchange.streamedContent),
          threadId: exchange.activeThreadId,
        });
      },
      progressListener: (response) => {
        logKailyDebug('[KAILY STREAM CHUNK]', response);
        logKailyDebug('[KAILY CUSTOM HTML FOUND]', Boolean(findCustomHtml(response)));
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        options.onProgress?.(response.data?.content || '', response);
      },
      toolMessageListener: (response) => {
        logKailyDebug('[KAILY STREAM CHUNK]', response);
        logKailyDebug('[KAILY CUSTOM HTML FOUND]', Boolean(findCustomHtml(response)));
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        options.onToolMessage?.(response.data?.content || '', response);
      },
      toolComponentMessageListener: (response) => {
        logKailyDebug('[KAILY STREAM CHUNK]', response);
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        const content = response.data?.content || '';
        const customComponents =
          extractCustomComponents(response.data) ||
          (looksLikeHtml(content) ? content : '') ||
          findCustomHtml(response);

        logKailyDebug('[KAILY CUSTOM HTML FOUND]', Boolean(customComponents));

        if (customComponents) {
          debugCustomUi('customHtml found in tool component message', {
            keys: typeof response.data === 'object' ? Object.keys(response.data || {}) : typeof response.data,
          });
          options.onComponent?.(customComponents, response);
        } else {
          debugCustomUi('no customHtml found in tool component message', {
            keys: typeof response.data === 'object' ? Object.keys(response.data || {}) : typeof response.data,
          });
        }
      },
    };

    exchange.timeoutId = window.setTimeout(() => {
      exchange.finish({
        content: exchange.streamedContent,
        messages: splitTextMessages(exchange.streamedContent),
        threadId: exchange.activeThreadId,
      });
    }, 90000);

    bot
      .message(
        {
          text,
          thread_id: exchange.activeThreadId,
          path: getCurrentPath(),
        },
        listeners
      )
      .then((response) => {
        logKailyDebug('[KAILY RAW RESPONSE]', response);
        logKailyDebug('[KAILY CUSTOM HTML FOUND]', Boolean(findCustomHtml(response)));
        exchange.activeThreadId = response.thread_id || exchange.activeThreadId;
        options.onThreadId?.(exchange.activeThreadId);
      })
      .catch((error) => exchange.fail(error));
  });
}
