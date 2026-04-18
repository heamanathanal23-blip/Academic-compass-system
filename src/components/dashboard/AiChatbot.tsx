import { useState, useRef, useEffect, useMemo } from "react";
import { Send, Bot, User, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { assistantService } from "@/services/assistantService";
import { useAuth } from "@/context";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function AiChatbot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Ask about today's plan, attendance, GPA, workload, timetable, access requests, or what needs improvement.",
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    if (user?.role === "admin") {
      return [
        "What is today's plan?",
        "What needs improvement?",
        "How many access requests are pending?",
        "Department faculty allocated",
      ];
    }

    if (user?.role === "faculty") {
      return [
        "What is today's plan?",
        "What needs improve?",
        "Who are my allocated students?",
        "What is my department allocation?",
      ];
    }

    return [
      "What is today's plan?",
      "What is my today time table?",
      "What is my GPA?",
      "What is my attendance?",
    ];
  }, [user?.role]);

  const queryMutation = useMutation({
    mutationFn: (query: string) => assistantService.query(query, user?.role as any),
    onSuccess: (response) => {
      setMessages((prev) => [...prev, { role: "assistant", content: response.answer }]);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I could not read the latest academic data right now. Please try again.",
        },
      ]);
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, queryMutation.isPending]);

  const handleSend = (text?: string) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    queryMutation.mutate(msg);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, duration: 0.4 }}
      className="glass-card flex flex-col h-[500px]"
    >
      <div className="flex items-center gap-2 border-b border-border/50 p-4">
        <div className="rounded-lg bg-primary/15 p-1.5">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <h3 className="font-heading text-sm font-semibold text-foreground">AI Academic Assistant</h3>
        <span className="ml-auto rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">Live Data</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}
            >
              {m.role === "assistant" && (
                <div className="mt-0.5 rounded-lg bg-primary/15 p-1.5 h-fit">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                }`}
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="mt-0.5 rounded-lg bg-accent/15 p-1.5 h-fit">
                  <User className="h-3.5 w-3.5 text-accent" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {queryMutation.isPending && (
          <div className="flex gap-3">
            <div className="mt-0.5 rounded-lg bg-primary/15 p-1.5 h-fit">
              <Bot className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="rounded-lg bg-secondary px-3.5 py-2.5 text-sm text-muted-foreground">
              Reading real academic data...
            </div>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 px-4 pb-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => handleSend(suggestion)}
              className="rounded-full border border-border/50 bg-secondary/50 px-3 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div className="border-t border-border/50 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              user?.role === "student"
                ? "Ask about GPA, attendance, timetable, or faculty..."
                : user?.role === "faculty"
                  ? "Ask about assigned students, workload, or interventions..."
                  : "Ask about approvals, departments, risk, or planning..."
            }
            className="bg-secondary border-border/50"
          />
          <Button type="submit" size="icon" disabled={!input.trim() || queryMutation.isPending} className="shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
