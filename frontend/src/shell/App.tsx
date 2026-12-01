import { Menu, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { __ } from '../lib/i18n';
import { route, routePattern, type RouteName } from '../lib/routes';
import { ChangePasswordDialog } from '../modules/identity/ChangePasswordDialog';
import { LoginPage } from '../modules/identity/pages/LoginPage';
import { useSession } from '../modules/identity/session';
import type { UserRole } from '../modules/identity/types';
import { AppLabelContext } from '../ui/appContext';
import { useFocusTrap } from '../ui/useFocusTrap';
import { APPS, findApp, type AppDefinition } from './apps';
import { HomePage } from './home/HomePage';
import { Sidebar } from './Sidebar';

/** Sidebar beside the page on wide screens; on narrow ones a slim bar whose button opens the same sidebar as a drawer. */
function Shell() {
  const { user, loading } = useSession();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Lives here, above the sidebar and the drawer, so it stays open when the drawer that offered it closes.
  const [changingPassword, setChangingPassword] = useState(false);
  const closePasswordDialog = useCallback(() => setChangingPassword(false), []);
  const changePassword = useCallback(() => {
    setDrawerOpen(false);
    setChangingPassword(true);
  }, []);

  // Without these a drawer left open would keep the page locked after Back, or after a tablet is turned to landscape.
  useEffect(() => setDrawerOpen(false), [pathname]);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const closeWhenWide = () => wide.matches && setDrawerOpen(false);
    wide.addEventListener('change', closeWhenWide);
    return () => wide.removeEventListener('change', closeWhenWide);
  }, []);

  if (loading) return <p className="p-6 text-gray-500">{__('Loading…')}</p>;
  if (user === null) return <Navigate to={route('login')} replace />;

  const currentApp = findApp(pathname);

  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print sticky top-0 hidden h-screen w-62 shrink-0 lg:block">
        <Sidebar onChangePassword={changePassword} />
      </aside>
      <header className="no-print on-brand sticky top-0 z-20 flex h-13 items-center gap-1 bg-brand px-1.5 text-white lg:hidden">
        <button type="button" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen} aria-label={__('Open menu')} className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/10">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="min-w-0 flex-1 truncate text-base font-semibold">{currentApp?.label ?? __('Kaizen')}</span>
      </header>
      {drawerOpen && <Drawer onClose={() => setDrawerOpen(false)} onChangePassword={changePassword} />}
      {changingPassword && <ChangePasswordDialog onClose={closePasswordDialog} />}
      <main className="min-w-0 flex-1">
        <AppLabelContext.Provider value={currentApp?.label ?? null}>
          <Outlet />
        </AppLabelContext.Provider>
      </main>
    </div>
  );
}

function Drawer({ onClose, onChangePassword }: { onClose: () => void; onChangePassword: () => void }) {
  const ref = useFocusTrap<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('overflow-hidden');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('overflow-hidden');
    };
  }, [onClose]);

  return (
    <div className="no-print fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-gray-950/50" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={__('Menu')} tabIndex={-1} className="drawer-in on-brand relative h-full w-70 max-w-[85vw] outline-none">
        <Sidebar onNavigate={onClose} onChangePassword={onChangePassword} />
        <button type="button" onClick={onClose} aria-label={__('Close menu')} className="absolute top-5 right-3 flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/10">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function RequireRole({ roles, children }: { roles: readonly UserRole[]; children: ReactNode }) {
  const { user } = useSession();
  if (user === null || !roles.includes(user.role)) return <p className="p-6 text-gray-500">{__('You do not have access to this page.')}</p>;
  return <>{children}</>;
}

const routeRoles = (app: AppDefinition, r: { roles?: readonly UserRole[] }) => r.roles ?? app.roles;

export function App() {
  return (
    <Routes>
      <Route path={routePattern('login')} element={<LoginPage />} />
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        {APPS.flatMap((app) =>
          app.routes.map((r) => (
            <Route key={r.name} path={routePattern(r.name as RouteName)} element={<RequireRole roles={routeRoles(app, r)}>{r.element}</RequireRole>} />
          )),
        )}
        <Route path="*" element={<p className="p-6 text-gray-500">{__('Page not found.')}</p>} />
      </Route>
    </Routes>
  );
}
