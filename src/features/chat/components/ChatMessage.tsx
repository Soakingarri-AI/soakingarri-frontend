import React from 'react';
import { SourceCitations } from './SourceCitations';
import { MessageAttachments } from './Attachments';
import { MarkdownContent } from './MarkdownContent';
import type { ChatMessageVM } from '../types';

interface ChatMessageProps {
  message: ChatMessageVM;
  /** Letter shown in the user's avatar. */
  userInitial: string;
}

/** One turn in the conversation: the user's question or the assistant's answer. */
export const ChatMessage: React.FC<ChatMessageProps> = ({ message: msg, userInitial }) =>
  msg.role === 'user' ? (
    <div className="flex justify-end gap-2 md:gap-4">
      <div className="bg-amber-500 text-black px-4 py-3 md:px-6 md:py-4 rounded-2xl rounded-tr-sm max-w-2xl min-w-0 break-words font-medium shadow-lg whitespace-pre-wrap">
        {msg.attachments && <MessageAttachments attachments={msg.attachments} />}
        {msg.content}
      </div>
      <div
        className="w-8 h-8 rounded-full overflow-hidden bg-gray-700 shrink-0 flex items-center justify-center text-xs font-bold text-black"
        style={{ background: '#F59E0B' }}
      >
        {userInitial}
      </div>
    </div>
  ) : (
    <div className="flex gap-2 md:gap-4">
      <div className="w-8 h-8 rounded-full bg-[#111] flex items-center justify-center shrink-0 border border-yellow-700/50 shadow-[0_0_10px_rgba(217,119,6,0.3)]">
        <img src="/logo.png" alt="" className="w-5 object-contain" />
      </div>
      <div
        className={`glass-panel px-4 py-4 md:px-6 md:py-5 rounded-2xl rounded-tl-sm max-w-3xl min-w-0 overflow-x-auto break-words leading-relaxed ${
          msg.isError ? 'text-red-400 border-red-500/30 whitespace-pre-wrap' : 'text-gray-200'
        }`}
      >
        {msg.isError ? msg.content : <MarkdownContent content={msg.content} />}
        {msg.sources && <SourceCitations sources={msg.sources} />}
      </div>
    </div>
  );
