import React from 'react';
import { Bell, CheckCheck, Trash2, X } from 'lucide-react';
import type { PersistentNotification, PlayerProfilePublic } from '../../shared/types.ts';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfilePublic | null;
  onMarkRead: (notificationId?: string) => void;
  onClearAll: () => void;
  onAction: (notification: PersistentNotification) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  profile,
  onMarkRead,
  onClearAll,
  onAction,
}) => {
  if (!open || !profile) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="fixed inset-0 z-50 bg-[#3B2322]/45 flex justify-end"
    >
      <div className="w-full max-w-md bg-[#FFF8EE] border-l-[3px] border-[#3B2322] h-full flex flex-col">
        <div className="bg-[#FFF3B0] border-b-[2.5px] border-[#3B2322] px-4 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#D97706]" />
            <h2 className="font-display text-lg font-extrabold text-[#3B2322]">
              Notifications ({profile.unreadNotificationCount})
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onMarkRead()}
              title="Mark all read"
              className="p-2 rounded-xl bg-white border border-[#3B2322] cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClearAll}
              title="Clear all"
              className="p-2 rounded-xl bg-white border border-[#3B2322] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Notifications"
              className="p-2 rounded-xl bg-white border border-[#3B2322] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {profile.notifications.length === 0 ? (
            <p className="text-center text-sm font-bold text-[#765855] py-10">
              Your kitchen bell is quiet right now!
            </p>
          ) : (
            profile.notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border-2 p-3.5 space-y-2 ${
                  n.read ? 'bg-white border-[#E5CFC2]' : 'bg-[#FFFDF0] border-[#3B2322]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C4DFF]">
                      {n.category.replace('_', ' ')}
                    </span>
                    <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                      {n.title}
                    </h3>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-[11px] font-extrabold text-[#159A73] cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
                <p className="text-xs font-bold text-[#5D3F3D]">{n.message}</p>
                {n.actionType && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(n.id);
                      onAction(n);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#FF4D7D] text-white text-xs font-extrabold game-btn cursor-pointer"
                  >
                    {n.actionType === 'join_room' ? `Join Room ${n.actionPayload}` : 'Open'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
