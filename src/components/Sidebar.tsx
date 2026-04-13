"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileText, Trash2, Loader2 } from "lucide-react";

interface DocMetadata {
  name: string;
  pages: number;
}

interface SidebarProps {
  documents: DocMetadata[];
  onUpload: (file: File) => Promise<void>;
  onClear: () => Promise<void>;
  isUploading: boolean;
}

export default function Sidebar({ documents, onUpload, onClear, isUploading }: SidebarProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type === "application/pdf") {
        await onUpload(file);
      } else {
        alert("Please upload a PDF document.");
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.type === "application/pdf") {
        await onUpload(file);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="w-[320px] h-full bg-white border-r border-[#E2E4E8] flex flex-col pt-8">
      <div className="px-6 mb-8">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
          Upload Documents
        </h2>
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition-colors ${
            isDragging ? "border-[#C8922A] bg-orange-50" : "border-[#1A2744] hover:border-[#1A2744]/70 hover:bg-gray-50"
          }`}
        >
          {isUploading ? (
            <Loader2 className="w-8 h-8 text-[#1A2744]/50 animate-spin mb-3" />
          ) : (
            <UploadCloud className="w-8 h-8 text-[#1A2744]/70 mb-3" />
          )}
          <p className="text-sm font-medium text-[#1A2744] text-center">
            {isUploading ? "Processing..." : "Drag & drop PDF here"}
          </p>
          <p className="text-xs text-gray-500 mt-1">or click to browse</p>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".pdf"
            className="hidden"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
          Indexed Portfolio ({documents.length})
        </h2>
        {documents.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No policies uploaded yet.</p>
        ) : (
          <ul className="space-y-3">
            {documents.map((doc, i) => (
              <li key={i} className="flex items-start space-x-3 bg-white p-3 rounded-md border border-[#E2E4E8] shadow-sm">
                <FileText className="w-5 h-5 text-[#1A2744] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                  <p className="text-xs text-gray-500">{doc.pages} pages</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="p-6 border-t border-[#E2E4E8]">
        <button
          onClick={onClear}
          disabled={documents.length === 0 || isUploading}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-4 h-4" />
          <span className="text-sm font-medium">Clear portfolio</span>
        </button>
      </div>
    </div>
  );
}
