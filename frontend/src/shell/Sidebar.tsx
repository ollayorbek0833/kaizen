import { ChevronDown, House } from 'lucide-react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { __ } from '../lib/i18n';
import { route, routePattern } from '../lib/routes';
import { useSession } from '../modules/identity/session';
import type { UserRole } from '../modules/identity/types';
import { Mark } from '../ui/Mark';
import { APPS, findApp, type AppDefinition, type MenuLink } from './apps';
import { UserMenu } from './UserMenu';

const ROW = 'flex h-10 items-center gap-3 rounded-md px-2.5 text-sm transition-colors';
const SUB_ROW = 'flex h-[34px] items-center rounded-md pr-2.5 pl-10 text-[13.5px] transition-colors';
const IDLE = 'font-medium text-sidebar-muted hover:bg-white/[0.08] hover:text-white';
const ACTIVE = 'bg-white/[0.14] font-semibold text-white';

/** Sits at the foot of the sidebar, apart from the day-to-day apps. */
const PINNED_APP = 'settings';

const canSee = (item: { roles?: readonly UserRole[] }, role: UserRole) => item.roles === undefined || item.roles.includes(role);

/** The menu link the current page sits under: the one whose address is the longest prefix of where we are. */
const activeLink = (links: readonly MenuLink[], pathname: string): MenuLink | undefined =>
  links
    .filter((l) => matchPath({ path: routePattern(l.name), end: false }, pathname))
    .sort((a, b) => routePattern(b.name).length - routePattern(a.name).length)[0];

interface EntryProps {
  app: AppDefinition;
  current: boolean;
  role: UserRole;
  pathname: string;
  onNavigate?: () => void;
}

/** One app. Only the app you are in shows its pages; an app with a single page is just a row. */
function AppEntry({ app, current, role, pathname, onNavigate }: EntryProps) {
  const menus = app.menus.filter((m) => canSee(m, role));
  const links = menus.flatMap((m) => (m.name !== undefined ? [m] : m.children.filter((c) => canSee(c, role))));
  const landing = route(app.routes[0].name);

  if (!current || links.length <= 1) {
    return (
      <Link to={landing} onClick={onNavigate} aria-current={current ? 'page' : undefined} className={`${ROW} ${current ? ACTIVE : IDLE}`}>
        <app.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
        {app.label}
      </Link>
    );
  }

  const active = activeLink(links, pathname);
  const subLink = (link: MenuLink) => (
    <li key={link.name}>
      <Link to={route(link.name)} onClick={onNavigate} aria-current={link === active ? 'page' : undefined} className={`${SUB_ROW} ${link === active ? ACTIVE : IDLE}`}>
        {link.label}
      </Link>
    </li>
  );

  return (
    <div>
      <Link to={landing} onClick={onNavigate} className={`${ROW} font-semibold text-white hover:bg-white/[0.08]`}>
        <app.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
        <span className="flex-1">{app.label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </Link>
      <ul className="mb-1.5 flex flex-col gap-0.5">
        {menus.map((m) =>
          m.name !== undefined ? (
            subLink(m)
          ) : (
            <li key={m.label}>
              {m.label !== app.label && <div className="pt-2 pr-2.5 pb-1 pl-10 text-xs font-medium text-sidebar-muted">{m.label}</div>}
              <ul aria-label={m.label} className="flex flex-col gap-0.5">{m.children.filter((c) => canSee(c, role)).map(subLink)}</ul>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

/** The app's navigation. `onNavigate` lets the mobile drawer close itself when a link is followed. */
export function Sidebar({ onNavigate, onChangePassword }: { onNavigate?: () => void; onChangePassword: () => void }) {
  const { user } = useSession();
  const { pathname } = useLocation();
  if (user === null) return null;

  const apps = APPS.filter((app) => app.roles.includes(user.role));
  const currentKey = findApp(pathname)?.key;
  const atHome = pathname === route('home');
  const entry = (app: AppDefinition) => <AppEntry key={app.key} app={app} current={app.key === currentKey} role={user.role} pathname={pathname} onNavigate={onNavigate} />;

  return (
    <div className="on-brand flex h-full flex-col bg-brand text-white">
      <Link to={route('home')} onClick={onNavigate} className="flex items-center gap-2.5 self-start px-[22px] pt-6 pb-5 text-[19px] font-bold tracking-[-0.01em]">
        <Mark />
        {__('Kaizen')}
      </Link>
      <nav aria-label={__('Apps')} className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3.5 pb-3">
        <Link to={route('home')} onClick={onNavigate} aria-current={atHome ? 'page' : undefined} className={`${ROW} ${atHome ? ACTIVE : IDLE}`}>
          <House className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
          {__('Home')}
        </Link>
        {apps.filter((app) => app.key !== PINNED_APP).map(entry)}
      </nav>
      <div className="flex flex-col gap-0.5 border-t border-white/15 px-3.5 pt-3 pb-4">
        {apps.filter((app) => app.key === PINNED_APP).map(entry)}
        <UserMenu onChangePassword={onChangePassword} />
      </div>
    </div>
  );
}
