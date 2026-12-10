import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, useAuth, useTheme } from '../lib/context';
import Icon, { LogoFull } from '../components/Icon';
import { Notice } from '../components/ui';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverUp, setServerUp] = useState(true);
  const [checking, setChecking] = useState(true);
  const api = useMemo(() => axios.create({ baseURL: API_BASE }), []);
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // Check if backend server is running before allowing login
  useEffect(() => {
    let cancelled = false;
    const checkServer = async () => {
      try {
        setChecking(true);
        await api.get('/health');
        if (!cancelled) setServerUp(true);
      } catch {
        if (!cancelled) setServerUp(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    checkServer();
    return () => {
      cancelled = true;
    };
  }, [api]);

  if (user) return <Navigate to={user.user.role === 'admin' ? '/admin' : '/employee'} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!serverUp) {
      setError('Server is down. Please wait for it to start and try again.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { username, password });
      login(res.data);
      navigate(res.data.user.role === 'admin' ? '/admin' : '/employee');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero-inner">
          <LogoFull height={150} variant="onDark" className="auth-hero-logo" />
          <p>Budgets, remittances and lot sales — one clear view for your whole team.</p>
          <ul>
            <li><Icon name="check" size={18} /> Approve budget proposals in a tap</li>
            <li><Icon name="check" size={18} /> Track collections and remittances</li>
            <li><Icon name="check" size={18} /> Live lot inventory by area</li>
          </ul>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-header">
            <div className="auth-brand">
              <LogoFull height={92} />
              <h1 className="sr-only">Lyncrest</h1>
              <span>Sign in to your workspace</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="form">
            <label>
              Username
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <div className="input-with-action">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {!serverUp && <Notice>Server is down. Please wait for it to run again.</Notice>}
            {serverUp && error && <Notice>{error}</Notice>}

            <button type="submit" className="full large" disabled={loading || !serverUp || checking}>
              {checking ? 'Checking server…' : loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="auth-footnote">© {new Date().getFullYear()} Lyncrest</p>
        </div>
      </section>
    </div>
  );
}
