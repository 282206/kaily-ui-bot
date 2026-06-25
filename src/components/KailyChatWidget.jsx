import { Bot, Loader2, MessageCircle, SendHorizonal, ShoppingCart, X } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { KailyCustomComponent } from './KailyCustomComponent.jsx';
import { hasKailyConfig, sendKailyMessage } from '../services/kailyClient.js';
import { findCustomHtml } from '../utils/customComponents.js';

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
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [threadId, setThreadId] = useState(undefined);
  const pendingMessageId = useRef(null);
  const componentHtmlRef = useRef('');
  const hasConfig = hasKailyConfig();
  const initialMessages = useMemo(
    () => [
      createMessage({
        content:
          'Hi, I’m your JioMart Assistant. Ask for groceries, essentials, offers, or product details.',
      }),
    ],
    []
  );
  const [messages, setMessages] = useState(initialMessages);

  const replacePendingMessage = useCallback((partial) => {
    const pendingId = pendingMessageId.current;
    setMessages((current) =>
      current.map((message) =>
        message.id === pendingId
          ? {
              ...message,
              ...partial,
            }
          : message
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
      componentHtmlRef.current = '';

      if (!hasConfig) {
        setMessages((current) => [
          ...current,
          createMessage({ role: 'user', content: text }),
          createMessage({
            content:
              'Add VITE_KAILY_TOKEN to .env.local, then restart the dev server to connect this chat.',
          }),
        ]);
        return;
      }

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
            if (componentHtmlRef.current) {
              return;
            }

            replacePendingMessage({
              content,
              isPending: false,
            });
          },
          onProgress: (content) => {
            if (componentHtmlRef.current) {
              return;
            }

            if (content) {
              replacePendingMessage({
                content,
                isPending: true,
              });
            }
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
          Boolean(message.customHtml || message._agent_custom_components || message.customComponents || findCustomHtml(message))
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
              : [
                  {
                    content: response.content || 'I could not find a response for that yet.',
                  },
                ];

        appendAssistantMessages(nextMessages);
        componentHtmlRef.current = '';
      } catch (error) {
        appendAssistantMessages([
          {
            content: formatError(error),
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [appendAssistantMessages, hasConfig, input, isSending, replacePendingMessage, threadId]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSend();
  };

  return (
    <>
      <button
        type="button"
        className="chat-launcher"
        aria-label="Open JioMart Assistant"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle size={24} />
      </button>

      {isOpen && (
        <section className="chat-widget" aria-label="JioMart Assistant chat">
          <header className="chat-header">
            <div className="chat-title-group">
              <span className="chat-avatar">
                <ShoppingCart size={18} />
              </span>
              <div>
                <h2>JioMart Assistant</h2>
                <p>{hasConfig ? 'Connected to Kaily' : 'Token needed'}</p>
              </div>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Close JioMart Assistant"
              onClick={() => setIsOpen(false)}
            >
              <X size={18} />
            </button>
          </header>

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
