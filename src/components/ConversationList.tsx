import { formatRelativeTime, cn } from '@/lib/utils';
import { Avatar } from './Avatar';
import type { Conversation } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';

type ConversationListProps = {
  conversations: Conversation[];
  activeId?: string;
  onSelect: (id: string) => void;
  className?: string;
};

export function ConversationList({ conversations, activeId, onSelect, className }: ConversationListProps) {
  const { user } = useAuth();

  if (conversations.length === 0) {
    return (
      <div className={cn('grid place-items-center p-8 text-center', className)}>
        <p className="text-sm text-gray-400 dark:text-gray-500">
          No conversations yet. Start chatting with a seller from a listing page.
        </p>
      </div>
    );
  }

  return (
    <div className={cn('divide-y divide-gray-100 dark:divide-gray-800', className)}>
      {conversations.map((convo) => {
        const otherPerson = convo.buyer_id === user?.id ? convo.seller : convo.buyer;
        const lastMsg = convo.lastMessage;
        const isActive = convo.id === activeId;

        return (
          <button
            key={convo.id}
            onClick={() => onSelect(convo.id)}
            className={cn(
              'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
              isActive
                ? 'bg-brand-50 dark:bg-brand-900/20'
                : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
            )}
          >
            <div className="relative shrink-0">
              <Avatar src={otherPerson?.avatar_url} name={otherPerson?.full_name || 'User'} size="md" />
              {convo.unreadCount && convo.unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {convo.unreadCount > 9 ? '9+' : convo.unreadCount}
                </span>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                  {otherPerson?.full_name || 'Unknown'}
                </p>
                {lastMsg && (
                  <span className="shrink-0 text-[10px] text-gray-400 dark:text-gray-500">
                    {formatRelativeTime(lastMsg.created_at)}
                  </span>
                )}
              </div>
              {lastMsg ? (
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {lastMsg.sender_id === user?.id && 'You: '}{lastMsg.message}
                </p>
              ) : (
                <p className="truncate text-xs text-gray-400 dark:text-gray-500">
                  New conversation
                </p>
              )}
              {convo.listing && (
                <p className="mt-0.5 truncate text-[10px] text-brand-600 dark:text-brand-400">
                  {convo.listing.title}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
