import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { Send, Bot, User } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ title: string; url: string }>;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const ragMutation = useMutation({
    mutationFn: (query: string) => apiClient.ragQuery(query),
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources,
        },
      ]);
    },
    onError: (error) => {
      console.error("Chat error:", error);
      let errorMessage =
        "Sorry, I encountered an error while processing your question. Please try again.";

      if (error.code === "ECONNABORTED" || error.message.includes("timeout")) {
        errorMessage =
          "The request is taking longer than expected. This might be due to processing a complex query. Please try again with a simpler question.";
      } else if (error.response?.status === 500) {
        errorMessage =
          "The AI service is temporarily unavailable. Please try again in a moment.";
      } else if (error.response?.status === 400) {
        errorMessage = "Please check your question and try again.";
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: errorMessage,
        },
      ]);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    ragMutation.mutate(input.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary-400 via-sports-gold to-primary-300 bg-clip-text text-transparent">
          AI Chat
        </h1>
        <p className="mt-2 text-sm text-gray-300">
          Ask questions about football news and get AI-powered answers
        </p>
      </div>

      {/* Chat Messages */}
      <div className="card-premium h-96 overflow-y-auto bg-gradient-to-b from-dark-800/50 to-dark-900/30 border border-dark-600/50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-500/20 to-sports-gold/20 rounded-full flex items-center justify-center mb-4">
                <Bot className="h-8 w-8 text-primary-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-100 mb-2">
                Start a conversation
              </h3>
              <p className="text-gray-300">
                Ask me anything about football news!
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`flex max-w-xs lg:max-w-md ${
                    message.role === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`flex-shrink-0 ${
                      message.role === "user" ? "ml-3" : "mr-3"
                    }`}
                  >
                    <div
                      className={`h-10 w-10 rounded-full flex items-center justify-center shadow-lg ${
                        message.role === "user"
                          ? "bg-gradient-to-br from-primary-500 to-primary-600 shadow-primary-500/25"
                          : "bg-gradient-to-br from-sports-gold/80 to-sports-gold shadow-sports-gold/25"
                      }`}
                    >
                      {message.role === "user" ? (
                        <User className="h-4 w-4 text-white" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>
                  </div>
                  <div
                    className={`px-4 py-3 rounded-2xl shadow-lg ${
                      message.role === "user"
                        ? "bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-primary-500/25"
                        : "bg-gradient-to-br from-dark-700/90 to-dark-800/90 text-gray-100 border border-dark-600/50 shadow-dark-900/25"
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    {message.sources && message.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-600/50">
                        <p className="text-xs font-semibold mb-2 text-gray-300 flex items-center">
                          <span className="w-2 h-2 bg-primary-400 rounded-full mr-2"></span>
                          Sources:
                        </p>
                        <div className="space-y-2">
                          {message.sources.slice(0, 3).map((source, i) => (
                            <a
                              key={i}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-primary-300 hover:text-primary-200 block truncate transition-all duration-200 hover:bg-primary-500/10 px-2 py-1 rounded-lg"
                            >
                              {source.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {ragMutation.isPending && (
              <div className="flex justify-start">
                <div className="flex max-w-xs lg:max-w-md">
                  <div className="flex-shrink-0 mr-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-sports-gold/80 to-sports-gold shadow-sports-gold/25 flex items-center justify-center">
                      <Bot className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-gradient-to-br from-dark-700/90 to-dark-800/90 text-gray-100 border border-dark-600/50 shadow-dark-900/25">
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-gradient-to-r from-primary-400 to-sports-gold rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-gradient-to-r from-primary-400 to-sports-gold rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-gradient-to-r from-primary-400 to-sports-gold rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Processing your question...
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chat Input */}
      <form
        onSubmit={handleSubmit}
        className="card-premium bg-gradient-to-r from-dark-800/50 to-dark-900/30 border border-dark-600/50"
      >
        <div className="flex space-x-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about football..."
            className="input-premium flex-1 bg-dark-700/50 border-dark-600/50 text-gray-100 placeholder-gray-400 focus:ring-primary-500/50 focus:border-primary-500/50"
            disabled={ragMutation.isPending}
          />
          <button
            type="submit"
            disabled={ragMutation.isPending || !input.trim()}
            className="btn-sports bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 shadow-lg shadow-primary-500/25"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
