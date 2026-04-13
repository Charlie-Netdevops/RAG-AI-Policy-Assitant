"use client";

import { useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatInterface from "../components/ChatInterface";
import { Shield, Plus } from "lucide-react";

interface DocMetadata {
  name: string;
  pages: number;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const [documents, setDocuments] = useState<DocMetadata[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/ingest", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setDocuments((prev) => [...prev, data.docMetadata]);
    } catch (error: any) {
      alert("Error uploading document: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearDocuments = async () => {
    try {
      await fetch("/api/ingest", { method: "DELETE" });
      setDocuments([]);
      setMessages([]);
    } catch (error) {
      alert("Failed to clear documents");
    }
  };

  const handleSendMessage = async (content: string) => {
    const userMsg: Message = { role: "user", content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat failed");

      setMessages([...newMessages, { role: "assistant", content: data.content }]);
    } catch (error: any) {
      setMessages([...newMessages, { role: "assistant", content: "Error: " + error.message }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleNewConversation = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-[var(--background)] font-sans text-gray-900">
      <header className="h-[72px] shrink-0 bg-[var(--color-navy)] flex items-center justify-between px-6 border-b border-[#0f172a]">
        <div className="flex items-center space-x-3">
          <Shield className="w-7 h-7 text-[#C8922A]" />
          <h1 className="text-xl font-semibold tracking-wide text-white">Policy Assistant</h1>
        </div>
        <button
          onClick={handleNewConversation}
          disabled={messages.length === 0}
          className="flex items-center space-x-2 px-4 py-2 border border-white/80 hover:bg-white/10 text-white rounded-md transition-colors text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>
      </header>
      
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          documents={documents}
          onUpload={handleUpload}
          onClear={handleClearDocuments}
          isUploading={isUploading}
        />
        <ChatInterface
          hasDocuments={documents.length > 0}
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isChatLoading}
        />
      </div>
    </div>
  );
}
