import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../../../lib/http';
import { __ } from '../../../lib/i18n';
import { route } from '../../../lib/routes';
import { Mark } from '../../../ui/Mark';
import { useSession } from '../session';

export function LoginPage() {
  const { user, login } = useSession();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (user !== null) return <Navigate to={route('home')} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setProcessing(true);
    setError(null);
    try {
      await login(username, password);
      navigate(route('home'), { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : __('Could not reach the server.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col min-[860px]:flex-row">
      <div className="ledger-paper on-brand flex flex-col justify-between gap-10 py-8 pr-11 pl-[6.5rem] text-white min-[860px]:min-h-screen min-[860px]:w-[46%]">
        <div className="flex items-center gap-3 text-[22px] font-bold tracking-[-0.01em]">
          <Mark size="lg" />
          {__('Kaizen')}
        </div>
        <p className="max-w-[13em] text-3xl leading-[1.12] font-bold tracking-[-0.025em] min-[860px]:text-[40px]">{__('Sales, purchases, stock and the books in one place.')}</p>
        <p className="text-[13px] text-sidebar-muted">{__('Powered by Team Kaizen')}</p>
      </div>
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="flex w-full max-w-[360px] flex-col gap-[18px]">
          <h1 className="mb-1.5 text-[28px] leading-tight font-bold tracking-[-0.02em]">{__('Log in')}</h1>
          <div>
            <label className="label" htmlFor="username">{__('Login')}</label>
            <input id="username" className="input py-[11px]" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" required />
          </div>
          <div>
            <label className="label" htmlFor="password">{__('Password')}</label>
            <div className="relative">
              <input id="password" type={showPassword ? 'text' : 'password'} className="input py-[11px] pr-12" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button
                type="button"
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-gray-500 hover:text-gray-900"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? __('Hide password') : __('Show password')}
                title={showPassword ? __('Hide password') : __('Show password')}
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </button>
            </div>
          </div>
          {error !== null && <p role="alert" className="rounded-lg bg-bad-bg px-3 py-2.5 font-medium text-bad">{error}</p>}
          <button className="btn mt-1.5 h-11 w-full" disabled={processing}>{processing ? __('Logging in…') : __('Log in')}</button>
        </form>
      </div>
    </div>
  );
}
