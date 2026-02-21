import { useState } from "react";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export const useAIChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "👋 Hi! I'm GoCom IntelliFix. I can help you debug, optimize, and improve your code. Try asking me to fix errors, explain code, or convert between languages!",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async (input: string, retryCount = 0) => {
    if (!input.trim()) return;

    if (retryCount === 0) {
      const userMsg: Message = { role: "user", content: input };
      setMessages((prev) => [...prev, userMsg]);
    }

    setIsLoading(true);

    try {
      const PROXY_URL = `/api/ai-simulate`;

      // Gemini requires conversation to start with 'user'
      let history = messages;
      if (history.length > 0 && history[0].role === "assistant") {
        history = history.slice(1);
      }

      const contents = history.concat(retryCount === 0 ? [{ role: "user", content: input }] : []).map(msg => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      }));

      const response = await fetch(PROXY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      });

      if (!response.ok) {
        if (response.status === 429 && retryCount < 3) {
          const waitTime = Math.pow(2, retryCount) * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
          return sendMessage(input, retryCount + 1);
        }

        const errorText = await response.text();
        throw new Error(`AI Chat failed (${response.status}): ${errorText.substring(0, 100)}`);
      }

      const data = await response.json();
      const text = data.text;

      if (text) {
        setMessages((prev) => [...prev, { role: "assistant", content: text }]);
      } else {
        throw new Error("Empty response from AI");
      }
    } catch (error) {
      console.error("Chat error:", error);
      toast.error("Failed to get AI response. Please try again.");
      if (retryCount === 0) setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  return { messages, isLoading, sendMessage };
};
