import React, { useEffect, useState, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Use env in production; on same network (e.g. mobile) use current host so API calls hit the PC
const API_BASE = import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000/api`
    : 'http://localhost:4000/api');

// Simple auth context
const AuthContext = createContext(null);

function useAuth() {
  return useContext(AuthContext);
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('auth');
    return stored ? JSON.parse(stored) : null;
  });

  const login = (data) => {
    setUser(data);
    localStorage.setItem('auth', JSON.stringify(data));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth');
  };

  const value = { user, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Axios helper with auth
function useApi() {
  const { user } = useAuth();
  const instance = axios.create({
    baseURL: API_BASE,
  });
  instance.interceptors.request.use((config) => {
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  });
  return instance;
}

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverUp, setServerUp] = useState(true);
  const [checking, setChecking] = useState(true);
  const api = axios.create({ baseURL: API_BASE });
  const { login } = useAuth();
  const navigate = useNavigate();

  // Check if backend server is running before allowing login
  useEffect(() => {
    const checkServer = async () => {
      try {
        setChecking(true);
        await api.get('/health');
        setServerUp(true);
      } catch {
        setServerUp(false);
      } finally {
        setChecking(false);
      }
    };
    checkServer();
  }, []);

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
      if (res.data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/employee');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="auth-card">
        <h1>MoonRow Real Estate</h1>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {(!serverUp || error) && (
            <div className="error">
              {!serverUp
                ? 'Server is down. Please wait for it to run again.'
                : error}
            </div>
          )}
          <button type="submit" disabled={loading || !serverUp || checking}>
            {checking ? 'Checking server...' : loading ? 'Signing in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}

function PrivateRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/" replace />;
  }
  if (role && user.user.role !== role) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AccountDrawer({ open, onClose }) {
  const { user } = useAuth();
  const api = useApi();
  const [activeTab, setActiveTab] = useState('password');
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [pwMsg, setPwMsg] = useState('');

  if (!open || !user) return null;

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (!pwForm.current_password || !pwForm.new_password) {
      setPwMsg('Please fill in all password fields.');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwMsg('New password and confirmation do not match.');
      return;
    }
    try {
      await api.patch('/me/password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setPwMsg('Password changed successfully.');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPwMsg(err.response?.data?.message || 'Failed to change password');
    }
  };

  const info = user.user;

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>Account</h3>
          <button className="secondary" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="drawer-tabs">
          <button
            className={activeTab === 'info' ? 'drawer-tab active' : 'drawer-tab'}
            onClick={() => setActiveTab('info')}
          >
            Info
          </button>
          <button
            className={activeTab === 'password' ? 'drawer-tab active' : 'drawer-tab'}
            onClick={() => setActiveTab('password')}
          >
            Password
          </button>
        </div>

        {activeTab === 'info' && (
          <div className="drawer-section">
            <p>
              <strong>Username:</strong> {info.username}
            </p>
            <p>
              <strong>Full name:</strong> {info.full_name || '—'}
            </p>
            <p>
              <strong>Designation:</strong> {info.designation || '—'}
            </p>
            <p>
              <strong>Role:</strong> {info.role}
            </p>
          </div>
        )}

        {activeTab === 'password' && (
          <form className="form" onSubmit={handleChangePassword}>
            <label>
              Current password
              <input
                type="password"
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                required
              />
            </label>
            <label>
              New password
              <input
                type="password"
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                value={pwForm.confirm_password}
                onChange={(e) =>
                  setPwForm({ ...pwForm, confirm_password: e.target.value })
                }
                required
              />
            </label>
            <button type="submit">Change Password</button>
            {pwMsg && <p className="hint">{pwMsg}</p>}
          </form>
        )}
      </aside>
    </>
  );
}

function TopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const handleLogout = () => {
    logout();
    navigate('/');
  };
  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <span className="app-title">Budget & Finance Manager</span>
        </div>
        <div className="topbar-right">
          {user && (
            <>
              <span className="user-pill">
                {user.user.full_name || user.user.username} (
                {user.user.designation || user.user.role})
              </span>
              <button className="secondary" onClick={() => setDrawerOpen(true)}>
                Account
              </button>
              <button className="secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </header>
      <AccountDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

function EmployeeDashboard() {
  const api = useApi();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    amount: '',
    category: '',
    use_date: '',
  });
  const [error, setError] = useState('');

  const loadProposals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/proposals');
      setProposals(res.data);
    } catch (err) {
      setError('Failed to load proposals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/proposals', {
        ...form,
        amount: parseFloat(form.amount),
      });
      setForm({
        title: '',
        description: '',
        amount: '',
        category: '',
        use_date: '',
      });
      setFormOpen(false);
      loadProposals();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create proposal');
    }
  };

  return (
    <div className="page">
      <TopBar />
      <main className="content">
        <div className="section-header">
          <h2>Your Budget Proposals</h2>
          <button onClick={() => setFormOpen(true)}>New Proposal</button>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Date Needed</th>
                  <th>Amount</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {proposals.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td>{p.use_date ? new Date(p.use_date).toLocaleDateString() : '-'}</td>
                    <td>₱{p.amount.toFixed(2)}</td>
                    <td>{p.category}</td>
                    <td>
                      <span className={`status-pill status-${p.status.toLowerCase()}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {proposals.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center' }}>
                      No proposals yet. Create your first one!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {formOpen && (
          <div className="modal-backdrop" onClick={() => setFormOpen(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h3>New Budget Proposal</h3>
              <form className="form" onSubmit={handleCreate}>
                <label>
                  Title
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Description
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>
                <label>
                  Amount (Philippine Peso)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Category
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </label>
                <label>
                  Date when funds will be used
                  <input
                    type="date"
                    value={form.use_date}
                    onChange={(e) => setForm({ ...form, use_date: e.target.value })}
                    required
                  />
                </label>
                <div className="modal-actions">
                  <button type="button" className="secondary" onClick={() => setFormOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit">Submit</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function AdminDashboard() {
  const api = useApi();
  const [tab, setTab] = useState('proposals');
  const [proposals, setProposals] = useState([]);
  const [txs, setTxs] = useState([]);
  const [filters, setFilters] = useState({ month: '', year: '' });
  const [userForm, setUserForm] = useState({
    username: '',
    password: '',
    full_name: '',
    designation: 'Koronadal',
    role: 'employee',
  });
  const [userMsg, setUserMsg] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [accountsMsg, setAccountsMsg] = useState('');
  const [deletionQueue, setDeletionQueue] = useState([]);
  const [queueMsg, setQueueMsg] = useState('');
  const [editingAccount, setEditingAccount] = useState(null);

  const loadProposals = async () => {
    const res = await api.get('/proposals');
    setProposals(res.data);
  };

  const loadTransactions = async () => {
    const params = {};
    if (filters.month) params.month = filters.month;
    if (filters.year) params.year = filters.year;
    const res = await api.get('/transactions', { params });
    setTxs(res.data);
  };

  const loadAccounts = async () => {
    try {
      const res = await api.get('/admin/users');
      setAccounts(res.data);
    } catch (err) {
      setAccountsMsg('Failed to load accounts');
    }
  };

  const loadDeletionQueue = async () => {
    try {
      const res = await api.get('/admin/deletion-queue');
      setDeletionQueue(res.data);
    } catch (err) {
      setQueueMsg('Failed to load deletion queue');
    }
  };

  useEffect(() => {
    loadProposals();
    loadAccounts();
    loadDeletionQueue();
  }, []);

  useEffect(() => {
    if (tab === 'transactions') {
      loadTransactions();
    }
  }, [tab, filters.month, filters.year]);

  const handleStatusChange = async (id, status) => {
    await api.patch(`/proposals/${id}/status`, { status });
    loadProposals();
    if (tab === 'transactions') {
      loadTransactions();
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMsg('');
    try {
      const res = await api.post('/admin/users', userForm);
      setUserMsg(
        `Created user ${res.data.username} (${res.data.full_name}, ${res.data.designation}) as ${res.data.role}`
      );
      setUserForm({
        username: '',
        password: '',
        full_name: '',
        designation: 'Koronadal',
        role: 'employee',
      });
      loadAccounts();
    } catch (err) {
      setUserMsg(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleResetPassword = async (id) => {
    setAccountsMsg('');
    try {
      const res = await api.patch(`/admin/users/${id}/reset-password`);
      setAccountsMsg(res.data?.message || 'Password reset.');
      loadAccounts();
    } catch (err) {
      setAccountsMsg(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const handleEditAccountClick = (u) => {
    setEditingAccount({
      id: u.id,
      full_name: u.full_name || '',
      designation: u.designation || 'Koronadal',
    });
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount) return;
    setAccountsMsg('');
    try {
      await api.patch(`/admin/users/${editingAccount.id}`, {
        full_name: editingAccount.full_name,
        designation: editingAccount.designation,
      });
      setAccountsMsg('Account details updated.');
      setEditingAccount(null);
      loadAccounts();
    } catch (err) {
      setAccountsMsg(err.response?.data?.message || 'Failed to update account');
    }
  };

  const handleRequestDelete = async (u) => {
    setQueueMsg('');
    try {
      const res = await api.post(`/admin/users/${u.id}/delete-request`);
      setQueueMsg(res.data?.message || 'Deletion request created.');
      loadDeletionQueue();
    } catch (err) {
      setQueueMsg(err.response?.data?.message || 'Failed to request deletion');
    }
  };

  const handleApproveDeletion = async (id) => {
    setQueueMsg('');
    try {
      const res = await api.patch(`/admin/deletion-queue/${id}/approve`);
      setQueueMsg(res.data?.message || 'Deletion approved.');
      loadDeletionQueue();
      loadAccounts();
    } catch (err) {
      setQueueMsg(err.response?.data?.message || 'Failed to approve deletion');
    }
  };

  const handleRejectDeletion = async (id) => {
    setQueueMsg('');
    try {
      const res = await api.patch(`/admin/deletion-queue/${id}/reject`);
      setQueueMsg(res.data?.message || 'Deletion request rejected.');
      loadDeletionQueue();
    } catch (err) {
      setQueueMsg(err.response?.data?.message || 'Failed to reject deletion');
    }
  };

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const years = [];
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 3; y <= currentYear + 1; y++) years.push(y);

  return (
    <div className="page">
      <TopBar />
      <main className="content">
        <div className="section-header">
          <h2>Admin Dashboard</h2>
        </div>

        <div className="tabs">
          <button
            className={tab === 'proposals' ? 'tab active' : 'tab'}
            onClick={() => setTab('proposals')}
          >
            Budget proposals
          </button>
          <button
            className={tab === 'transactions' ? 'tab active' : 'tab'}
            onClick={() => setTab('transactions')}
          >
            Transactions
          </button>
          <button
            className={tab === 'accounts' ? 'tab active' : 'tab'}
            onClick={() => setTab('accounts')}
          >
            Registered accounts
          </button>
          <button
            className={tab === 'create' ? 'tab active' : 'tab'}
            onClick={() => setTab('create')}
          >
            Create account
          </button>
        </div>

        {tab === 'accounts' && (
          <section className="card">
            <h3>Registered Accounts</h3>
            {accountsMsg && <p className="hint">{accountsMsg}</p>}
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full name</th>
                    <th>Designation</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((u) => (
                    <React.Fragment key={u.id}>
                      <tr>
                        <td>{u.username}</td>
                        <td>{u.full_name}</td>
                        <td>{u.designation}</td>
                        <td>
                          <div className="button-group">
                        <button
                          className="secondary"
                          onClick={() => handleEditAccountClick(u)}
                        >
                          Edit
                        </button>
                            <button
                              className="secondary"
                          onClick={() => handleResetPassword(u.id)}
                            >
                              Reset password to 123
                        </button>
                        <button
                          className="danger"
                          onClick={() => handleRequestDelete(u)}
                        >
                          Request delete
                            </button>
                          </div>
                        </td>
                      </tr>
                      {editingAccount && editingAccount.id === u.id && (
                        <tr>
                          <td colSpan="4">
                            <form className="form" onSubmit={handleUpdateAccount}>
                              <label>
                                Full name
                                <input
                                  type="text"
                                  value={editingAccount.full_name}
                                  onChange={(e) =>
                                    setEditingAccount({
                                      ...editingAccount,
                                      full_name: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </label>
                              <label>
                                Designation
                                <select
                                  value={editingAccount.designation}
                                  onChange={(e) =>
                                    setEditingAccount({
                                      ...editingAccount,
                                      designation: e.target.value,
                                    })
                                  }
                                  required
                                >
                                  <option value="Koronadal">Koronadal</option>
                                  <option value="Surallah">Surallah</option>
                                </select>
                              </label>
                              <div className="button-group">
                                <button
                                  type="button"
                                  className="secondary"
                                  onClick={() => setEditingAccount(null)}
                                >
                                  Cancel
                                </button>
                                <button type="submit">Save</button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                  {accounts.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center' }}>
                        No accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          <div style={{ marginTop: '1.25rem' }}>
            <h4>Deletion queue (requires second admin)</h4>
            {queueMsg && <p className="hint">{queueMsg}</p>}
            <div className="table-wrapper" style={{ marginTop: '0.5rem' }}>
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full name</th>
                    <th>Designation</th>
                    <th>Requested by</th>
                    <th>Requested at</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deletionQueue.map((r) => (
                    <tr key={r.id}>
                      <td>{r.user_username}</td>
                      <td>{r.user_full_name}</td>
                      <td>{r.user_designation}</td>
                      <td>{r.requested_by_username}</td>
                      <td>{new Date(r.created_at).toLocaleString()}</td>
                      <td>
                        <div className="button-group">
                          <button
                            className="success"
                            onClick={() => handleApproveDeletion(r.id)}
                          >
                            Approve
                          </button>
                          <button
                            className="secondary"
                            onClick={() => handleRejectDeletion(r.id)}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {deletionQueue.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        No pending deletions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </section>
        )}

        {tab === 'create' && (
          <section className="card">
            <h3>Create User Account</h3>
            <form className="form" onSubmit={handleCreateUser}>
              <label>
                Username
                <input
                  type="text"
                  value={userForm.username}
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  required
                />
              </label>
              <label>
                Full name
                <input
                  type="text"
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  required
                />
              </label>
              <label>
                Designation
                <select
                  value={userForm.designation}
                  onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })}
                  required
                >
                  <option value="Koronadal">Koronadal</option>
                  <option value="Surallah">Surallah</option>
                </select>
              </label>
              <label>
                Role
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <button type="submit">Create User</button>
              {userMsg && <p className="hint">{userMsg}</p>}
            </form>
          </section>
        )}

        {tab === 'proposals' && (
          <section className="card">
            <h3>All Budget Proposals</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Employee</th>
                    <th>Designation</th>
                    <th>Date Needed</th>
                    <th>Amount</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {proposals.map((p) => (
                    <tr key={p.id}>
                      <td>{p.title}</td>
                      <td>{p.employee_full_name || p.employee_username}</td>
                      <td>{p.employee_designation || '-'}</td>
                      <td>{p.use_date ? new Date(p.use_date).toLocaleDateString() : '-'}</td>
                      <td>₱{p.amount.toFixed(2)}</td>
                      <td>{p.category}</td>
                      <td>
                        <span className={`status-pill status-${p.status.toLowerCase()}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        {p.status === 'PENDING' && (
                          <div className="button-group">
                            <button
                              className="success"
                              onClick={() => handleStatusChange(p.id, 'APPROVED')}
                            >
                              Approve
                            </button>
                            <button
                              className="danger"
                              onClick={() => handleStatusChange(p.id, 'REJECTED')}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {proposals.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center' }}>
                        No proposals yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'transactions' && (
          <section className="card">
            <h3>Transactions</h3>
            <div className="form inline-form" style={{ marginBottom: '0.75rem' }}>
              <label>
                Month
                <select
                  value={filters.month}
                  onChange={(e) => setFilters({ ...filters, month: e.target.value })}
                >
                  <option value="">Any</option>
                  {months.map((m) => {
                    const date = new Date(2000, m - 1, 1);
                    const label = date.toLocaleString(undefined, { month: 'long' });
                    return (
                      <option key={m} value={m}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label>
                Year
                <select
                  value={filters.year}
                  onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                >
                  <option value="">Any</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="hint">Filter the transactions list by month and year.</p>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount (₱)</th>
                    <th>Description</th>
                    <th>Proposal</th>
                    <th>Created By</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id}>
                      <td>{new Date(t.date).toLocaleDateString()}</td>
                      <td>{t.type}</td>
                      <td>₱{t.amount.toFixed(2)}</td>
                      <td>{t.description}</td>
                      <td>{t.proposal_title || '-'}</td>
                      <td>{t.created_by_name}</td>
                    </tr>
                  ))}
                  {txs.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        No transactions for selected period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/employee"
            element={
              <PrivateRoute role="employee">
                <EmployeeDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <PrivateRoute role="admin">
                <AdminDashboard />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
