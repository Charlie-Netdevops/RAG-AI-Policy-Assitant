"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Loader2, User, Shield, FileText } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatInterfaceProps {
  hasDocuments: boolean;
  messages: Message[];
  onSendMessage: (msg: string) => Promise<void>;
  isLoading: boolean;
}

const SAMPLE_QUESTIONS = [
  "What are my obligations under FOIP?",
  "Who is responsible for data breach notification?",
  "What constitutes a privacy impact assessment?",
];

export default function ChatInterface({
  hasDocuments,
  messages,
  onSendMessage,
  isLoading,
}: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input);
    setInput("");
  };

  const renderMessageContent = (content: string) => {
    // Basic formatting for citations
    const regex = /(\[Source:[^\]]+\])/g;
    const parts = content.split(regex);
    
    return parts.map((part, i) => {
      if (regex.test(part)) {
        return (
          <span key={i} className="inline-flex items-center space-x-1 bg-[#EEF2FF] text-[#1A2744] px-2 py-0.5 rounded-full text-xs font-semibold mx-1 shadow-sm mt-1 mb-1">
            <FileText className="w-3 h-3" />
            <span>{part}</span>
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--background)]">
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center space-y-8">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-[#E2E4E8] mb-4">
              <Shield className="w-10 h-10 text-[#C8922A]" />
            </div>
            
            {!hasDocuments ? (
              <div>
                <h3 className="text-2xl font-semibold text-[#1A2744] mb-2">Upload a policy document to get started</h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  Drag and drop a PDF into the portfolio sidebar. Legal documents are analyzed securely to provide citing answers.
                </p>
              </div>
            ) : (
              <div>
                <h3 className="text-2xl font-semibold text-[#1A2744] mb-6">Inquire your policy portfolio</h3>
                <div className="flex flex-wrap justify-center gap-3 max-w-2xl mx-auto w-full">
                  {SAMPLE_QUESTIONS.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(q)}
                      className="px-5 py-2 rounded-full border border-[#1A2744] bg-transparent hover:bg-[#1A2744]/5 text-[#1A2744] font-medium transition-colors text-sm shadow-sm"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 max-w-3xl mx-auto w-full">
            {messages.map((msg, i) => (
              <div key={i} className={`flex max-w-[85%] ${msg.role === "user" ? "ml-auto" : ""}`}>
                <div className={`flex space-x-4 ${msg.role === "user" ? "flex-row-reverse space-x-reverse" : ""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${
                    msg.role === "user" ? "bg-white border border-[#E2E4E8]" : "bg-white border border-[#E2E4E8]"
                  }`}>
                    {msg.role === "user" ? <User className="w-4 h-4 text-[#1A2744]" /> : <Shield className="w-4 h-4 text-[#C8922A]" />}
                  </div>
                  <div className={`px-5 py-4 rounded-2xl ${
                    msg.role === "user" 
                      ? "bg-[#1A2744] text-white shadow-md rounded-tr-sm" 
                      : "bg-white text-gray-800 shadow-sm border border-[#E2E4E8] rounded-tl-sm"
                  }`}>
                    <div className="whitespace-pre-wrap leading-relaxed text-[15px]">
                      {msg.role === "assistant" ? renderMessageContent(msg.content) : msg.content}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex max-w-[85%]">
                <div className="flex space-x-4">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 bg-white border border-[#E2E4E8] shadow-sm">
                    <Shield className="w-4 h-4 text-[#C8922A]" />
                  </div>
                  <div className="px-5 py-4 rounded-2xl bg-white border border-[#E2E4E8] shadow-sm rounded-tl-sm flex items-center space-x-3 text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#C8922A]" />
                    <span className="text-sm font-medium tracking-wide">Searching policies...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>
        )}
      </div>

      <div className="p-6 bg-transparent">
        <form onSubmit={handleSubmit} className="relative max-w-3xl mx-auto shadow-md rounded-xl">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasDocuments || isLoading}
            placeholder={
              !hasDocuments
                ? "Upload a document first..."
                : "Ask a question about the policies..."
            }
            className="w-full bg-white border border-[#E2E4E8] rounded-xl px-5 py-4 pr-16 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1A2744]/20 focus:border-[#1A2744] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 shadow-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || !hasDocuments || isLoading}
            className="absolute right-3 top-3 p-2 rounded-lg bg-[#1A2744] hover:bg-[#111A2E] text-white transition-colors disabled:opacity-50 disabled:bg-gray-400 shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
