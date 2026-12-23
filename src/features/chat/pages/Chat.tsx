import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Modal } from 'antd';
import { useUser } from '@/features/auth';
import { ROUTES } from '@/shared/config/routes';
import { getFirstName } from '@/shared/lib/format';
import { useAsk, useAskSession, useDeleteAskSession } from '../api/useAsk';
import type { AskSource, LearningMode } from '../api/types';
import { useAttachmentDraft } from '../hooks/useAttachmentDraft';
import { useBowl } from '../hooks/useBowl';
import { attachmentsFromMeta } from '../utils/attachments';
import {
  BowlIndicator,
  ChatBackground,
  ChatComposer,
  ChatEmptyState,
  ChatHeader,
  ChatMessage,
  ChatNotFound,
} from '../components';
import type { ChatHandoff, ChatMessageVM } from '../types';

export const Chat: React.FC = () => {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user } = useUser();

  const sessionQuery = useAskSession(sessionId);
  const askMutation = useAsk();
  const deleteMutation = useDeleteAskSession();
  const draft = useAttachmentDraft();
  const { bowl, mix, pour, clear } = useBowl();

  const [messages, setMessages] = useState<ChatMessageVM[]>([]);
  const [input, setInput] = useState('');
  const [learningMode, setLearningMode] = useState<LearningMode>('normal');
  const bottomRef = useRef<HTMLDivElement>(null);
  const bowlRef = useRef<HTMLDivElement>(null);
  // Session last answered on this screen; its reload shouldn't move the reader.
  const answeredSessionRef = useRef<string | undefined>(undefined);
  // The chat on screen now, for callbacks that outlive the render that made them.
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;

  // Only in the chat it belongs to, in case the user has moved to another one.
  const showBowl =
    !!bowl &&
    messages.length > 0 &&
    (sessionId === bowl.askedIn || (!!bowl.answeredIn && sessionId === bowl.answeredIn));
  const bowlPhase = showBowl ? bowl.phase : undefined;
  const busy = askMutation.isPending || bowlPhase === 'mixing';

  // Rebuild the message list whenever we switch sessions or the session's history loads.
  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
      return;
    }
    if (sessionQuery.data) {
      setMessages(
        sessionQuery.data.messages.map((m) => ({
          id: m.id,
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
          sources: (m.meta?.sources as AskSource[] | undefined) ?? undefined,
          attachments: attachmentsFromMeta(m.meta),
        }))
      );
      setLearningMode(sessionQuery.data.learning_mode || 'normal');
    }
  }, [sessionId, sessionQuery.data]);

  useEffect(() => {
    if (bowlPhase === 'pouring') {
      // Start the reader at the top of the answer rather than its end.
      bowlRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (bowlPhase === 'mixing' || !sessionId || answeredSessionRef.current !== sessionId) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, bowlPhase, sessionId]);

  const send = (text: string) => {
    const prompt = text.trim();
    if (!prompt || busy || draft.isUploading) return;

    const sent = draft.take();
    const attachments = sent.map((p) => p.attachment!);

    setMessages((prev) => [
      ...prev,
      {
        id: `local-user-${Date.now()}`,
        role: 'user',
        content: prompt,
        attachments: attachments.length ? attachments : undefined,
      },
    ]);
    setInput('');
    mix(prompt, sessionId);

    askMutation.mutate(
      {
        prompt,
        session_id: sessionId,
        learning_mode: learningMode,
        ...(attachments.length ? { attachment_ids: attachments.map((a) => a.id) } : {}),
      },
      {
        onSuccess: (data) => {
          draft.release(sent);
          // The user opened another chat meanwhile; the answer is saved in its own.
          if (sessionIdRef.current !== sessionId) {
            clear();
            return;
          }
          answeredSessionRef.current = data.session_id;
          pour(data.session_id);
          setMessages((prev) => [
            ...prev,
            {
              id: data.message_id,
              role: 'assistant',
              content: data.answer,
              sources: data.sources,
            },
          ]);
          setLearningMode(data.learning_mode);
          if (!sessionId) {
            navigate(ROUTES.chatSession(data.session_id), { replace: true });
          }
        },
        onError: () => {
          // The files are still uploaded, so put them back for a retry to reuse.
          draft.restore(sent);
          clear();
          if (sessionIdRef.current !== sessionId) return;
          setMessages((prev) => [
            ...prev,
            {
              id: `local-error-${Date.now()}`,
              role: 'assistant',
              content: "Something went wrong answering that — please try again.",
              isError: true,
            },
          ]);
        },
      }
    );
  };

  // A question typed on the dashboard is asked here, so it gets the bowl too.
  const handoff = (location.state as ChatHandoff | null)?.prompt;
  useEffect(() => {
    if (!handoff) return;
    // Deferred so StrictMode's throwaway first mount doesn't send it twice.
    const timer = setTimeout(() => {
      // Drop it from history so a refresh doesn't ask again.
      navigate(location.pathname, { replace: true, state: null });
      send(handoff);
    });
    return () => clearTimeout(timer);
    // `send` changes every render; only a new handoff should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoff]);

  const handleDelete = () => {
    if (!sessionId) return;
    Modal.confirm({
      title: 'Delete this chat?',
      content: 'This permanently deletes the session and all its messages.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () => {
        deleteMutation.mutate(sessionId, {
          onSuccess: () => navigate(ROUTES.chat),
        });
      },
    });
  };

  const title = sessionId
    ? sessionQuery.data?.title ?? (sessionQuery.isLoading ? 'Loading…' : 'Chat')
    : 'New Chat';

  const showEmptyState = !sessionQuery.isLoading && messages.length === 0;
  const sessionNotFound = !!sessionId && sessionQuery.isError;
  const userInitial = user?.full_name?.[0]?.toUpperCase() ?? 'U';

  // While the bowl is out, the new answer waits below it, hidden, then is poured.
  const last = messages.at(-1);
  const newAnswer = showBowl && bowl.answeredIn && last?.role === 'assistant' ? last : undefined;
  const newAnswerClass = bowlPhase === 'pouring' ? 'answer-poured' : 'hidden';

  // One flat keyed list, so the bowl keeps animating when the answer lands after it.
  const thread = messages.map((msg) => (
    <div key={msg.id} className={msg === newAnswer ? newAnswerClass : undefined}>
      <ChatMessage message={msg} userInitial={userInitial} />
    </div>
  ));
  if (showBowl) {
    thread.splice(
      newAnswer ? thread.length - 1 : thread.length,
      0,
      <BowlIndicator key={`bowl-${bowl.startedAt}`} ref={bowlRef} phase={bowl.phase} words={bowl.words} />
    );
  }

  return (
    <>
      <ChatBackground />

      <ChatHeader
        title={title}
        learningMode={learningMode}
        onLearningModeChange={setLearningMode}
        busy={busy}
        onDelete={sessionId ? handleDelete : undefined}
        deleting={deleteMutation.isPending}
      />

      <div className="relative z-10 flex-1 overflow-y-auto p-3 md:p-6 flex flex-col gap-6 custom-scrollbar pb-32">
        <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 flex-1">
          {sessionNotFound ? (
            <ChatNotFound onNewChat={() => navigate(ROUTES.chat)} />
          ) : showEmptyState ? (
            <ChatEmptyState firstName={getFirstName(user?.full_name)} />
          ) : (
            thread
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <ChatComposer
        value={input}
        onChange={setInput}
        onSend={() => send(input)}
        busy={busy}
        pending={draft.pending}
        isUploading={draft.isUploading}
        accept={draft.accept}
        onFilesSelected={draft.addFiles}
        onRemoveAttachment={draft.remove}
      />
    </>
  );
};
