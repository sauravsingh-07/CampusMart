import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Layout } from '@/components/Navbar';
import { ConversationList } from '@/components/ConversationList';
import { ChatWindow } from '@/components/ChatWindow';
import { EmptyState } from '@/components/EmptyState';
import type { Conversation, Message } from '@/lib/types';
import { cn } from '@/lib/utils';

export function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('id');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('conversations')
      .select(
        `
        *,
        buyer:buyer_id ( id, full_name, avatar_url, college_name ),
        seller:seller_id ( id, full_name, avatar_url, college_name ),
        listing:listing_id ( id, title, price, status, images:listing_images ( id, image_url ) )
      `
      )
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (error) {
      setLoading(false);
      return;
    }

    const convos = (data || []) as unknown as Conversation[];

    // Fetch last messages and unread counts
    for (const convo of convos) {
      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', convo.id)
        .order('created_at', { ascending: false })
        .limit(1);

      convo.lastMessage = (messages?.[0] as Message) || undefined;

      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', convo.id)
        .neq('sender_id', user.id)
        .is('read_at', null);

      convo.unreadCount = count || 0;
    }

    setConversations(convos);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Realtime subscription for new messages
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('conversations')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
        },
        () => {
          fetchConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'conversations',
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchConversations]);

  // Load active conversation with messages
  useEffect(() => {
    if (!activeId || conversations.length === 0) {
      setActiveConversation(null);
      return;
    }
    const convo = conversations.find((c) => c.id === activeId);
    if (convo) {
      // Fetch messages for this conversation
      supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeId)
        .order('created_at', { ascending: true })
        .then(({ data }) => {
          setActiveConversation({
            ...convo,
            messages: (data || []) as Message[],
          });
        });
    }
  }, [activeId, conversations]);

  function handleSelect(id: string) {
    setSearchParams({ id });
  }

  const showChat = !!activeConversation;
  const showListOnMobile = !showChat;

  return (
    <Layout>
      <div className="mb-4">
        <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
          Messages
        </h1>
      </div>

      <div className="grid h-[calc(100vh-13rem)] grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-3">
        {/* Conversation list */}
        <div
          className={cn(
            'overflow-y-auto lg:col-span-1 lg:border-r lg:border-gray-200 dark:lg:border-gray-800',
            showListOnMobile ? 'block' : 'hidden lg:block'
          )}
        >
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="skeleton h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-3 w-24 rounded" />
                    <div className="skeleton h-2 w-full rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No conversations"
              description="Start chatting with a seller from a listing page."
            />
          ) : (
            <ConversationList
              conversations={conversations}
              activeId={activeId || undefined}
              onSelect={handleSelect}
            />
          )}
        </div>

        {/* Chat window */}
        <div
          className={cn(
            'lg:col-span-2',
            showChat ? 'block' : 'hidden lg:block'
          )}
        >
          {activeConversation ? (
            <ChatWindow
              conversation={activeConversation}
              onBack={() => setSearchParams({})}
            />
          ) : (
            <div className="grid h-full place-items-center">
              <div className="text-center">
                <MessageSquare className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
                <p className="mt-3 text-sm text-gray-400 dark:text-gray-500">
                  Select a conversation to start chatting
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
