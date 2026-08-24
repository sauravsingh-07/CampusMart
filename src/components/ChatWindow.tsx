import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, ArrowLeft, CheckCheck, Check, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatChatTime, formatPrice, cn } from '@/lib/utils';
import { Avatar } from './Avatar';
import type { Conversation, Message } from '@/lib/types';

type ChatWindowProps = {
  conversation: Conversation;
  onBack?: () => void;
  className?: string;
};

export function ChatWindow({ conversation, onBack, className }: ChatWindowProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>(conversation.messages || []);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const otherPerson = conversation.buyer_id === user?.id ? conversation.seller : conversation.buyer;
  const listing = conversation.listing;

  // Fetch full message history
  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true });

    if (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching messages:', error.message);
      return;
    }
    setMessages(data || []);
  }, [conversation.id]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel(`messages:${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === (payload.new as Message).id)) return prev;
            return [...prev, payload.new as Message];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === (payload.new as Message).id ? (payload.new as Message) : m))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation.id]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark messages from the other person as read
  useEffect(() => {
    if (!user) return;
    const unreadFromOther = messages.filter(
      (m) => m.sender_id !== user.id && !m.read_at
    );
    if (unreadFromOther.length === 0) return;

    (async () => {
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .in(
          'id',
          unreadFromOther.map((m) => m.id)
        );
    })();
  }, [messages, user]);

  async function handleSend() {
    if (!input.trim() || !user) return;
    setSending(true);
    const messageText = input.trim();
    setInput('');

    const { error } = await supabase.from('messages').insert({
      conversation_id: conversation.id,
      sender_id: user.id,
      message: messageText,
    });

    // Update conversation updated_at
    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversation.id);

    if (error) {
      showToast('Failed to send message. Please try again.', 'error');
      setInput(messageText);
    }

    setSending(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className={cn('flex h-full flex-col', className)}>
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-200 p-4 dark:border-gray-800">
        {onBack && (
          <button
            onClick={onBack}
            className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <Avatar src={otherPerson?.avatar_url} name={otherPerson?.full_name || 'User'} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-gray-900 dark:text-white">
            {otherPerson?.full_name || 'Unknown'}
          </h3>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {otherPerson?.college_name || ''}
          </p>
        </div>
      </div>

      {/* Listing context bar */}
      {listing && (
        <button
          onClick={() => navigate(`/listings/${listing.id}`)}
          className="flex items-center gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3 text-left transition-colors hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900/50 dark:hover:bg-gray-800/50"
        >
          {listing.images?.[0]?.image_url ? (
            <img
              src={listing.images[0].image_url}
              alt={listing.title}
              className="h-12 w-12 rounded-lg object-cover"
            />
          ) : (
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-gray-200 dark:bg-gray-700">
              <ImageIcon className="h-5 w-5 text-gray-400" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{listing.title}</p>
            <p className="text-sm font-bold text-brand-600 dark:text-brand-400">
              {formatPrice(listing.price)}
            </p>
          </div>
        </button>
      )}

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4 dark:bg-gray-950"
      >
        {messages.length === 0 && (
          <div className="grid h-full place-items-center">
            <div className="text-center">
              <p className="text-sm text-gray-400 dark:text-gray-500">
                No messages yet. Start the conversation!
              </p>
            </div>
          </div>
        )}
        {messages.map((msg) => {
          const isMine = msg.sender_id === user?.id;
          return (
            <div
              key={msg.id}
              className={cn('flex', isMine ? 'justify-end' : 'justify-start')}
            >
              <div
                className={cn(
                  'max-w-[75%] rounded-2xl px-4 py-2.5 text-sm',
                  isMine
                    ? 'rounded-br-md bg-brand-600 text-white'
                    : 'rounded-bl-md bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-gray-100'
                )}
              >
                <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                <div className={cn('mt-1 flex items-center justify-end gap-1', isMine ? 'text-brand-100' : 'text-gray-400')}>
                  <span className="text-[10px]">{formatChatTime(msg.created_at)}</span>
                  {isMine && (
                    msg.read_at ? <CheckCheck className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="input max-h-32 flex-1 resize-none py-2.5"
            style={{ minHeight: '44px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
