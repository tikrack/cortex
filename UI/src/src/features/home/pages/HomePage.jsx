import { useEffect, useRef, useState } from "preact/hooks";
import { IconArrowUp, IconTrash, IconPlus } from "@tabler/icons-preact";

import DOMPurify from "dompurify";
import { subscribeToWebView } from "../../../libs/webviewBridge.js";

const HomePage = () => {
  const isCalling = useRef(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const assistantId = useRef(null);

  const [conversation, setConversation] = useState([]);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [conversation]);

  const handleQuestion = (e) => {
    e.preventDefault();

    if (isCalling.current) return;

    const question = inputRef.current?.value?.trim();

    if (!question) return;

    if (!window.chrome?.webview) {
      console.error("WebView is not available");
      return;
    }

    const requestId = `assistant-${Date.now()}`;

    isCalling.current = true;
    assistantId.current = requestId;

    setIsSending(true);

    setConversation((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: "user",
        message: question,
      },
      {
        id: requestId,
        role: "agent",
        message: "",
        loading: true,
        completed: false,
      },
    ]);

    inputRef.current.value = "";

    try {
      window.chrome.webview.postMessage({
        method: "ask-question",
        data: { question },
      });
    } catch (error) {
      console.error(error);

      isCalling.current = false;
      assistantId.current = null;

      setIsSending(false);

      setConversation((prev) =>
        prev.map((item) =>
          item.id === requestId
            ? {
                ...item,
                loading: false,
                completed: true,
                message: "<p>Connection failed. Please try again.</p>",
              }
            : item,
        ),
      );
    }
  };

  useEffect(() => {
    return subscribeToWebView((msg) => {
      if (msg?.type !== "answer-question") return;

      switch (msg.data?.type) {
        case "text": {
          if (!isCalling.current || !assistantId.current) return;

          const content = String(msg.data.data ?? "");
          const currentId = assistantId.current;

          setConversation((prev) =>
            prev.map((item) =>
              item.id === currentId
                ? {
                    ...item,
                    message: item.message + content,
                  }
                : item,
            ),
          );

          break;
        }

        case "done": {
          const currentId = assistantId.current;

          isCalling.current = false;
          assistantId.current = null;

          setIsSending(false);

          if (currentId) {
            setConversation((prev) =>
              prev.map((item) =>
                item.id === currentId
                  ? {
                      ...item,
                      loading: false,
                      completed: true,
                    }
                  : item,
              ),
            );
          }

          break;
        }

        default:
          break;
      }
    });
  }, []);

  const clearConversation = () => {
    if (isCalling.current) return;
    setConversation([]);
  };

  const sanitizeHTML = (html) => ({
    __html: DOMPurify.sanitize(html, {
      USE_PROFILES: {
        html: true,
      },
      FORBID_TAGS: [
        "script",
        "iframe",
        "object",
        "embed",
        "form",
        "input",
        "button",
        "style",
      ],
      FORBID_ATTR: ["onclick", "onerror", "onload"],
    }),
  });

  return (
    <div className="h-dvh w-full flex flex-col text-[#202124] overflow-hidden">
      {/* Header */}
      <header className="h-[66px] shrink-0 border-b border-[#f0f0f0] flex items-center justify-between px-5 md:px-8 z-10">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-[#40bf95] flex items-center justify-center shadow-sm shadow-[#40bf95]/20">
            <span className="text-white font-bold text-lg">C</span>
          </div>

          <span className="font-semibold text-[16px] tracking-tight text-[#252a32]">
            Cortex
          </span>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          disabled={isSending || conversation.length === 0}
          title="Clear conversation"
          aria-label="Clear conversation"
          className="size-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <IconTrash size={19} stroke={1.8} />
        </button>
      </header>

      {/* Chat */}
      <main
        ref={scrollRef}
        className="flex-1 w-full overflow-y-auto overscroll-contain scroll-smooth"
      >
        <div className="w-full px-4 md:px-8 lg:px-10 py-8">
          {conversation.length === 0 ? (
            /* Welcome */
            <div className="min-h-[65vh] flex flex-col items-center justify-center text-center">
              <div className="size-[58px] rounded-[20px] bg-[#eaf8f2] flex items-center justify-center mb-7">
                <span className="text-[#40bf95] text-3xl font-semibold">C</span>
              </div>

              <h1 className="text-[25px] md:text-[32px] font-semibold tracking-tight text-[#252a32]">
                What would you like to explore today?
              </h1>

              <p className="mt-3 text-[14px] md:text-[15px] text-gray-400">
                Start a conversation. Your ideas begin here.
              </p>
            </div>
          ) : (
            /* Conversation */
            <div className="flex flex-col gap-9 w-full">
              {conversation.map((item) => (
                <div
                  key={item.id}
                  className={`flex w-full ${
                    item.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {item.role === "user" ? (
                    /* User Message */
                    <div className="max-w-[95%] md:max-w-[80%] bg-[#f3f5f6] text-[#252a32] rounded-[22px] rounded-br-[6px] px-5 py-3.5">
                      <p className="text-[15px] leading-[1.85] whitespace-pre-wrap break-words">
                        {item.message}
                      </p>
                    </div>
                  ) : (
                    /* HTML Response */
                    <div className="w-full max-w-full md:max-w-[96%]">
                      {item.completed ? (
                        <div
                          className="
                            cortex-content

                            text-[15px]
                            md:text-[16px]
                            leading-[1.9]
                            text-[#343a40]
                            break-words
                            overflow-x-auto

                            [&_h1]:text-[27px]
                            [&_h1]:font-bold
                            [&_h1]:tracking-tight
                            [&_h1]:text-[#202124]
                            [&_h1]:mt-8
                            [&_h1]:mb-5

                            [&_h2]:text-[22px]
                            [&_h2]:font-semibold
                            [&_h2]:tracking-tight
                            [&_h2]:text-[#252a32]
                            [&_h2]:mt-7
                            [&_h2]:mb-4

                            [&_h3]:text-[18px]
                            [&_h3]:font-semibold
                            [&_h3]:mt-6
                            [&_h3]:mb-3

                            [&_p]:my-4

                            [&_ul]:list-disc
                            [&_ul]:ps-7
                            [&_ul]:my-5

                            [&_ol]:list-decimal
                            [&_ol]:ps-7
                            [&_ol]:my-5

                            [&_li]:my-2
                            [&_li]:ps-1

                            [&_a]:text-[#259c76]
                            [&_a]:underline
                            [&_a]:underline-offset-4

                            [&_strong]:font-semibold
                            [&_strong]:text-[#252a32]

                            [&_blockquote]:border-s-[3px]
                            [&_blockquote]:border-[#40bf95]
                            [&_blockquote]:bg-[#f7faf8]
                            [&_blockquote]:rounded-r-xl
                            [&_blockquote]:ps-5
                            [&_blockquote]:py-2
                            [&_blockquote]:my-5

                            [&_pre]:bg-[#171b22]
                            [&_pre]:text-[#e6edf3]
                            [&_pre]:rounded-2xl
                            [&_pre]:p-5
                            [&_pre]:my-6
                            [&_pre]:overflow-x-auto

                            [&_pre_code]:text-[#e6edf3]
                            [&_pre_code]:text-[13px]
                            [&_pre_code]:leading-7

                            [&_code]:font-mono
                            [&_code]:text-[13px]
                            [&_code]:bg-[#f1f3f5]
                            [&_code]:text-[#d34b65]
                            [&_code]:rounded-md
                            [&_code]:px-1.5
                            [&_code]:py-0.5

                            [&_table]:w-full
                            [&_table]:border-collapse
                            [&_table]:my-6
                            [&_table]:text-sm

                            [&_thead]:bg-[#f5f7f7]

                            [&_th]:font-semibold
                            [&_th]:text-[#252a32]

                            [&_th]:p-3
                            [&_td]:p-3

                            [&_th]:border
                            [&_td]:border
                            [&_th]:border-[#e8ebed]
                            [&_td]:border-[#e8ebed]

                            [&_hr]:my-8
                            [&_hr]:border-[#e9ecef]

                            [&_img]:max-w-full
                            [&_img]:rounded-2xl
                            [&_img]:my-5

                            [&_a:hover]:text-[#187c5d]
                          "
                          dangerouslySetInnerHTML={sanitizeHTML(item.message)}
                        />
                      ) : (
                        /* Loading */
                        <div className="flex items-center gap-2 py-3">
                          <span className="size-2 rounded-full bg-[#40bf95] animate-bounce" />

                          <span className="size-2 rounded-full bg-[#40bf95] animate-bounce [animation-delay:150ms]" />

                          <span className="size-2 rounded-full bg-[#40bf95] animate-bounce [animation-delay:300ms]" />

                          <span className="text-[13px] text-gray-400 ml-2">
                            Thinking...
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="h-8" />
        </div>
      </main>

      {/* Input Area */}
      <footer className="shrink-0 w-full bg-white px-3 md:px-6 pt-3 pb-[max(18px,env(safe-area-inset-bottom))]">
        <div className="w-full">
          <form
            onSubmit={handleQuestion}
            className="
              w-full
              max-w-[900px]
              mx-auto
              min-h-[64px]
              bg-white
              border
              border-[#e5e8e9]
              rounded-[20px]
              shadow-[0_3px_18px_rgba(0,0,0,0.045)]
              flex
              items-center
              gap-3
              px-3
              py-2
              transition-all
              duration-200
              focus-within:border-[#40bf95]
              focus-within:shadow-[0_4px_22px_rgba(64,191,149,0.10)]
            "
          >
            <input
              ref={inputRef}
              type="text"
              name="question"
              autoComplete="off"
              disabled={isSending}
              placeholder="Message Cortex..."
              className="
                flex-1
                min-w-0
                h-11
                bg-transparent
                outline-none
                border-none
                px-3
                text-[15px]
                text-[#30343b]
                placeholder:text-[#a0a5aa]
                placeholder:font-normal
                disabled:opacity-50
              "
            />

            <button
              type="submit"
              disabled={isSending}
              aria-label="Send message"
              className="
                size-11
                shrink-0
                rounded-[15px]
                bg-[#40bf95]
                hover:bg-[#32aa82]
                active:scale-95
                text-white
                flex
                items-center
                justify-center
                transition-all
                duration-200
                disabled:opacity-40
                disabled:cursor-not-allowed
              "
            >
              <IconArrowUp size={22} stroke={2.5} />
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
