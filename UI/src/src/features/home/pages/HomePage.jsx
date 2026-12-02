
import { useEffect, useRef, useState } from "preact/hooks";
import { IconArrowUp, IconSparkles, IconTrash } from "@tabler/icons-preact";
import { subscribeToWebView } from "../../../libs/webviewBridge.js";

const HomePage = () => {
    const isCalling = useRef(false);
    const scrollRef = useRef(null);
    const inputRef = useRef(null);
    const assistantId = useRef(null);

    const [conversation, setConversation] = useState([]);
    const [isSending, setIsSending] = useState(false);

    // Scroll automatically to the latest message
    useEffect(() => {
        if (!scrollRef.current) return;

        scrollRef.current.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: "smooth",
        });
    }, [conversation]);

    // Send question
    const handleQuestion = (e) => {
        e.preventDefault();

        if (isCalling.current) return;

        const form = e.currentTarget;
        const question = inputRef.current?.value?.trim();

        if (!question) return;

        if (!window.chrome?.webview) {
            console.error("WebView is not available.");
            return;
        }

        const responseId = `assistant-${Date.now()}`;
        assistantId.current = responseId;

        isCalling.current = true;
        setIsSending(true);

        setConversation((prev) => [
            ...prev,
            {
                id: `user-${Date.now()}`,
                role: "user",
                message: question,
            },
            {
                id: responseId,
                role: "agent",
                message: "",
                loading: true,
            },
        ]);

        form.reset();

        try {
            window.chrome.webview.postMessage({
                method: "ask-question",
                data: {
                    question,
                },
            });
        } catch (error) {
            isCalling.current = false;
            setIsSending(false);

            setConversation((prev) =>
                prev.map((item) =>
                    item.id === responseId
                        ? {
                            ...item,
                            loading: false,
                            message: "ارتباط با سرور برقرار نشد. دوباره تلاش کن.",
                        }
                        : item
                )
            );

            console.error(error);
        }
    };

    // Receive streamed responses
    useEffect(() => {
        return subscribeToWebView((msg) => {
            if (msg?.type !== "answer-question") return;

            switch (msg.data?.type) {
                case "text": {
                    const content = String(msg.data.data ?? "");

                    if (isCalling.current && assistantId.current) {
                        const currentId = assistantId.current;

                        setConversation((prev) =>
                            prev.map((item) =>
                                item.id === currentId
                                    ? {
                                        ...item,
                                        message: item.message + content,
                                    }
                                    : item
                            )
                        );
                    } else if (content) {
                        setConversation((prev) => [
                            ...prev,
                            {
                                id: `agent-${Date.now()}`,
                                role: "agent",
                                message: content,
                            },
                        ]);
                    }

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
                                    ? { ...item, loading: false }
                                    : item
                            )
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

    return (
        <div className="h-dvh w-full flex flex-col bg-[#fafbfc] text-[#202124] overflow-hidden">

            {/* Header */}
            <header className="h-16 shrink-0 border-b border-gray-200/70 bg-white/90 backdrop-blur-xl flex items-center justify-between px-5 md:px-8 z-10">

                <div className="flex items-center gap-3">
                    <div className="size-10 rounded-2xl bg-[#e8f7f1] flex items-center justify-center">
                        <IconSparkles size={22} className="text-[#269b76]" />
                    </div>

                    <div className="flex flex-col">
            <span className="font-semibold text-[15px] tracking-tight">
              Cortex
            </span>
                        <span className="text-[11px] text-gray-400">
              AI Assistant
            </span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={clearConversation}
                    disabled={isSending || conversation.length === 0}
                    title="Clear conversation"
                    className="size-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    <IconTrash size={19} />
                </button>
            </header>

            {/* Chat Messages */}
            <main
                ref={scrollRef}
                className="flex-1 overflow-y-auto overscroll-contain scroll-smooth"
            >
                <div className="max-w-3xl mx-auto w-full px-4 md:px-8 py-8 md:py-12">

                    {conversation.length === 0 ? (
                        <div className="min-h-[55vh] flex flex-col items-center justify-center text-center">

                            <div className="size-16 rounded-3xl bg-[#e8f7f1] flex items-center justify-center mb-6 shadow-sm">
                                <IconSparkles size={32} className="text-[#269b76]" />
                            </div>

                            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-800">
                                How can I help you?
                            </h1>

                            <p className="mt-3 text-sm md:text-base text-gray-400 max-w-sm leading-7">
                                Ask anything. I'm here to help you think, create and explore new ideas.
                            </p>

                        </div>
                    ) : (
                        <div className="flex flex-col gap-8 md:gap-10">

                            {conversation.map((item) => (
                                <div
                                    key={item.id}
                                    className={`flex w-full ${
                                        item.role === "user"
                                            ? "justify-end"
                                            : "justify-start"
                                    }`}
                                >

                                    {item.role === "user" ? (

                                        /* User Message */
                                        <div className="max-w-[88%] md:max-w-[75%] bg-[#edf1f5] text-[#252a32] rounded-[22px] rounded-br-[6px] px-4 md:px-5 py-3.5">
                                            <p className="text-[14px] md:text-[15px] leading-7 whitespace-pre-wrap break-words">
                                                {item.message}
                                            </p>
                                        </div>

                                    ) : (

                                        /* Assistant Message */
                                        <div className="w-full max-w-full md:max-w-[95%]">

                                            <div className="flex items-center gap-2 mb-3">
                                                <div className="size-7 rounded-lg bg-[#e8f7f1] flex items-center justify-center shrink-0">
                                                    <IconSparkles
                                                        size={16}
                                                        className="text-[#269b76]"
                                                    />
                                                </div>

                                                <span className="text-[13px] font-semibold text-gray-700">
                          Cortex
                        </span>
                                            </div>

                                            <div className="pl-1 md:pl-9">

                                                {item.message ? (
                                                    <div className="text-[14px] md:text-[15px] leading-[1.95] text-[#343a40] whitespace-pre-wrap break-words [overflow-wrap:anywhere] selection:bg-[#d9f3e9]">
                                                        {item.message}
                                                        {item.loading && (
                                                            <span className="inline-block w-[2px] h-[17px] bg-[#40bf95] ml-1 align-middle animate-pulse rounded-full" />
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 py-2">
                                                        <span className="size-2 rounded-full bg-[#40bf95] animate-bounce" />
                                                        <span className="size-2 rounded-full bg-[#40bf95] animate-bounce [animation-delay:150ms]" />
                                                        <span className="size-2 rounded-full bg-[#40bf95] animate-bounce [animation-delay:300ms]" />
                                                        <span className="text-xs text-gray-400 ml-1">
                              Thinking...
                            </span>
                                                    </div>
                                                )}

                                            </div>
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
            <footer className="shrink-0 bg-gradient-to-t from-[#fafbfc] via-[#fafbfc] to-transparent px-4 md:px-8 pt-5 pb-[max(20px,env(safe-area-inset-bottom))]">

                <div className="max-w-3xl mx-auto w-full">

                    <form
                        onSubmit={handleQuestion}
                        className="group w-full min-h-[60px] bg-white border border-gray-200 rounded-[22px] shadow-[0_4px_25px_rgba(0,0,0,0.045)] flex items-center gap-3 px-3 py-2 transition-all duration-200 focus-within:border-[#40bf95] focus-within:shadow-[0_4px_25px_rgba(64,191,149,0.12)]"
                    >

                        <input
                            ref={inputRef}
                            type="text"
                            name="question"
                            autoComplete="off"
                            disabled={isSending}
                            placeholder="Message Cortex..."
                            className="flex-1 min-w-0 h-11 bg-transparent outline-none border-none px-3 text-[14px] md:text-[15px] text-gray-700 placeholder:text-gray-400 placeholder:font-normal disabled:opacity-50"
                        />

                        <button
                            type="submit"
                            disabled={isSending}
                            aria-label="Send message"
                            className="size-11 shrink-0 rounded-[15px] bg-[#40bf95] hover:bg-[#32aa82] active:scale-95 text-white flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_3px_8px_rgba(64,191,149,0.2)]"
                        >
                            <IconArrowUp size={22} stroke={2.5} />
                        </button>

                    </form>

                    <p className="text-center text-[11px] text-gray-400 mt-3">
                        Cortex can make mistakes. Check important information.
                    </p>

                </div>
            </footer>

        </div>
    );
};

export default HomePage;
