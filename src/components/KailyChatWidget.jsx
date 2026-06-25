import { Bot, Clock, Loader2, MessageCircle, Plus, SendHorizonal, ShoppingCart, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KailyCustomComponent } from './KailyCustomComponent.jsx';
import { sendKailyMessage } from '../services/kailyClient.js';
import { findCustomHtml } from '../utils/customComponents.js';

const THREADS_KEY = 'kaily_threads';
const MAX_THREADS = 20;

function loadStoredThreads() {
  try {
    return JSON.parse(localStorage.getItem(THREADS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveThreads(threads) {
  try {
    localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
  } catch {}
}

function formatThreadDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  if (date.getTime() >= todayStart) return 'Today';
  if (date.getTime() >= yesterdayStart) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function createMessage(partial) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role: 'assistant',
    content: '',
    customComponents: '',
    customHtml: '',
    _agent_custom_components: '',
    ...partial,
  };
}

function formatError(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unable to reach JioMart Assistant.';
}

export function KailyChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [threadId, setThreadId] = useState(undefined);
  const [messages, setMessages] = useState([]);
  const [threads, setThreads] = useState(loadStoredThreads);
  const pendingMessageId = useRef(null);
  const componentHtmlRef = useRef('');

  useEffect(() => {
    if (!threadId || messages.length === 0) return;

    const firstUserMessage = messages.find((m) => m.role === 'user');
    const title = firstUserMessage?.content?.slice(0, 48) || 'Conversation';

    setThreads((prev) => {
      const filtered = prev.filter((t) => t.id !== threadId);
      const next = [{ id: threadId, title, messages, updatedAt: Date.now() }, ...filtered].slice(
        0,
        MAX_THREADS
      );
      saveThreads(next);
      return next;
    });
  }, [messages, threadId]);

  const loadThread = useCallback((thread) => {
    setThreadId(thread.id);
    setMessages(thread.messages);
    setIsDrawerOpen(false);
  }, []);

  const startNewConversation = useCallback(() => {
    setThreadId(undefined);
    setMessages([]);
    setIsDrawerOpen(false);
  }, []);

  const replacePendingMessage = useCallback((partial) => {
    const pendingId = pendingMessageId.current;
    setMessages((current) =>
      current.map((message) =>
        message.id === pendingId ? { ...message, ...partial } : message
      )
    );
  }, []);

  const appendAssistantMessages = useCallback((nextMessages) => {
    const pendingId = pendingMessageId.current;
    pendingMessageId.current = null;
    setMessages((current) => [
      ...current.filter((message) => message.id !== pendingId),
      ...nextMessages.map((message) => createMessage(message)),
    ]);
  }, []);

  const handleSend = useCallback(
    async (messageText) => {
      const text = String(messageText || input).trim();

      if (!text || isSending) {
        return;
      }

      setInput('');
      setIsDrawerOpen(false);
      componentHtmlRef.current = '';

      const pendingMessage = createMessage({
        content: '',
        isPending: true,
      });

      pendingMessageId.current = pendingMessage.id;
      setMessages((current) => [
        ...current,
        createMessage({ role: 'user', content: text }),
        pendingMessage,
      ]);
      setIsSending(true);

      try {
        const response = await sendKailyMessage(text, {
          threadId,
          onThreadId: setThreadId,
          onDelta: (content) => {
            if (componentHtmlRef.current) return;
            replacePendingMessage({ content, isPending: false });
          },
          onProgress: (content) => {
            if (componentHtmlRef.current) return;
            if (content) replacePendingMessage({ content, isPending: true });
          },
          onComponent: (customComponents) => {
            componentHtmlRef.current = customComponents;
            replacePendingMessage({
              content: '',
              customComponents,
              customHtml: customComponents,
              _agent_custom_components: customComponents,
              isPending: false,
            });
          },
        });

        if (response.threadId) {
          setThreadId(response.threadId);
        }

        const responseMessages = response.messages || [];
        const responseHasCustomUi = responseMessages.some((message) =>
          Boolean(
            message.customHtml ||
              message._agent_custom_components ||
              message.customComponents ||
              findCustomHtml(message)
          )
        );
        const nextMessages = responseHasCustomUi
          ? responseMessages
          : componentHtmlRef.current
            ? [
                {
                  customComponents: componentHtmlRef.current,
                  customHtml: componentHtmlRef.current,
                  _agent_custom_components: componentHtmlRef.current,
                },
              ]
            : responseMessages.length
              ? responseMessages
              : [{ content: response.content || 'I could not find a response for that yet.' }];

        appendAssistantMessages(nextMessages);
        componentHtmlRef.current = '';
      } catch (error) {
        appendAssistantMessages([{ content: formatError(error) }]);
      } finally {
        setIsSending(false);
      }
    },
    [appendAssistantMessages, input, isSending, replacePendingMessage, threadId]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSend();
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="chat-launcher"
          aria-label="Open JioMart Assistant"
          onClick={() => setIsOpen(true)}
        >
          <MessageCircle size={24} />
        </button>
      )}

      {isOpen && (
        <section className="chat-widget" aria-label="JioMart Assistant chat">
          <header className="chat-header">
            <div className="chat-title-group">
              <button
                type="button"
                className="icon-button"
                aria-label="Conversation history"
                onClick={() => setIsDrawerOpen((v) => !v)}
              >
                <Clock size={16} />
              </button>
              <span className="chat-avatar">
                <ShoppingCart size={18} />
              </span>
              <div>
                <h2>JioMart Assistant</h2>
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                className="icon-button"
                aria-label="New conversation"
                onClick={startNewConversation}
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Close JioMart Assistant"
                onClick={() => setIsOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div className="chat-body">
            <div className="chat-messages">
              {messages.map((message) => {
                const customHtml =
                  message.customHtml ||
                  message._agent_custom_components ||
                  message.customComponents ||
                  findCustomHtml(message);

                return (
                  <article
                    key={message.id}
                    className={`chat-message chat-message--${message.role}${
                      customHtml ? ' chat-message--custom custom-ui-message' : ''
                    }`}
                  >
                    {message.role === 'assistant' && !customHtml && (
                      <span className="message-icon">
                        <Bot size={15} />
                      </span>
                    )}
                    {customHtml ? (
                      <div className="custom-ui-message-content">
                        <KailyCustomComponent
                          html={customHtml}
                          message={message}
                          sendMessage={handleSend}
                        />
                      </div>
                    ) : (
                      <div className="message-bubble">
                        {message.content && <p>{message.content}</p>}
                        {message.isPending && !message.content && (
                          <span className="typing-state">
                            <Loader2 size={15} className="spin" />
                            Searching JioMart
                          </span>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {isDrawerOpen && (
              <div className="thread-drawer" role="dialog" aria-label="Conversation history">
                <div className="thread-drawer-header">
                  <span>Past conversations</span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Close history"
                    onClick={() => setIsDrawerOpen(false)}
                  >
                    <X size={15} />
                  </button>
                </div>
                {threads.length === 0 ? (
                  <p className="thread-empty">No past conversations yet.</p>
                ) : (
                  <ul className="thread-list">
                    {threads.map((thread) => (
                      <li key={thread.id}>
                        <button
                          type="button"
                          className={`thread-item${thread.id === threadId ? ' thread-item--active' : ''}`}
                          onClick={() => loadThread(thread)}
                        >
                          <span className="thread-title">{thread.title}</span>
                          <span className="thread-date">{formatThreadDate(thread.updatedAt)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <form className="chat-input-row" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask for atta, snacks, soaps, offers..."
              aria-label="Message JioMart Assistant"
              disabled={isSending}
            />
            <button type="submit" disabled={isSending || !input.trim()}>
              {isSending ? <Loader2 size={18} className="spin" /> : <SendHorizonal size={18} />}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
