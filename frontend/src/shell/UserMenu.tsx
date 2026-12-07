import { ChevronsUpDown, KeyRound, LogOut } from 'lucide-react';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { initials } from '../lib/format';
import { __ } from '../lib/i18n';
import { useSession } from '../modules/identity/session';
import { ROLE_LABEL } from './apps';
import { useDismiss } from './useDismiss';

interface UserAction {
  key: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
}

/** The signed-in user at the foot of the sidebar; the menu opens upward. */
export function UserMenu({ onChangePassword }: { onChangePassword: () => void }) {
  const { user, logout } = useSession();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const ref = useDismiss<HTMLDivElement>(open, useCallback(() => setOpen(false), []));
  if (user === null) return null;
  const name = user.fullName ?? user.username;

  // Account actions; a new one is one more entry here.
  const actions: readonly UserAction[] = [
    { key: 'password', label: __('Change password'), icon: <KeyRound className="h-4 w-4" aria-hidden="true" />, onSelect: onChangePassword },
    { key: 'logout', label: __('Log out'), icon: <LogOut className="h-4 w-4" aria-hidden="true" />, onSelect: logout },
  ];

  // Focus goes back to the menu button first, so a dialog the action opens can return it there when it closes.
  const select = (action: UserAction) => {
    setOpen(false);
    trigger.current?.focus();
    action.onSelect();
  };

  return (
    <div ref={ref} className="relative" onKeyDown={(e) => e.key === 'Escape' && trigger.current?.focus()}>
      <button ref={trigger} type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.08]">
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold">{initials(name) || '?'}</span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block truncate text-xs text-sidebar-muted">{ROLE_LABEL[user.role]}</span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-sidebar-muted" aria-hidden="true" />
      </button>
      {open && (
        <div className="on-light absolute right-0 bottom-full left-0 z-30 mb-2 rounded-lg border border-gray-300 bg-white py-1 text-gray-900 shadow-lg">
          <div className="border-b border-gray-200 px-3.5 py-2.5">
            <div className="truncate font-semibold">{name}</div>
            <div className="truncate text-xs text-gray-500">@{user.username}</div>
          </div>
          {actions.map((a) => (
            <button key={a.key} type="button" onClick={() => select(a)} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-gray-100">
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
