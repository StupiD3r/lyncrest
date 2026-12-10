import { useEffect, useMemo, useState } from 'react';
import { useApi } from '../lib/context';
import { downloadCSV, formatDate, formatDateTime, peso } from '../lib/utils';
import AppLayout from '../components/AppLayout';
import Icon from '../components/Icon';
import LotList from '../components/LotList';
import {
  Avatar,
  EmptyState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  ResponsiveTable,
  Segmented,
  StatCard,
  StatusPill,
} from '../components/ui';

const EMPTY_USER = { username: '', password: '', full_name: '', designation: 'Koronadal', role: 'employee' };

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: new Date(2000, i, 1).toLocaleString(undefined, { month: 'long' }),
}));

export default function AdminDashboard() {
  const api = useApi();
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState(null);

  // Proposals
  const [proposals, setProposals] = useState([]);
  const [proposalsLoading, setProposalsLoading] = useState(false);
  const [proposalFilter, setProposalFilter] = useState('ALL');
  const [deciding, setDeciding] = useState(null);

  // Overview
  const [summary, setSummary] = useState(null);
  const [summaryRange, setSummaryRange] = useState('month');

  // Transactions
  const [txs, setTxs] = useState([]);
  const [txLoading, setTxLoading] = useState(false);
  const [filters, setFilters] = useState({ month: '', year: '' });

  // Accounts
  const [accounts, setAccounts] = useState([]);
  const [accountsMsg, setAccountsMsg] = useState(null);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deletionQueue, setDeletionQueue] = useState([]);
  const [queueMsg, setQueueMsg] = useState(null);

  // Create user
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [userMsg, setUserMsg] = useState(null);
  const [creating, setCreating] = useState(false);

  // Lots
  const [lots, setLots] = useState([]);
  const [lotsLoading, setLotsLoading] = useState(false);
  const [lotViewMode, setLotViewMode] = useState('grid');
  const [lotMsg, setLotMsg] = useState('');
  const [addLotOpen, setAddLotOpen] = useState(false);
  const [lotForm, setLotForm] = useState({ address: '', city_municipality: 'Koronadal City' });

  // Performance
  const [performance, setPerformance] = useState([]);
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [performanceMsg, setPerformanceMsg] = useState('');

  const showToast = (text, tone = 'success') => setToast({ text, tone });
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadProposals = async () => {
    setProposalsLoading(true);
    try {
      const res = await api.get('/proposals');
      setProposals(res.data);
    } catch {
      showToast('Failed to load proposals', 'error');
    } finally {
      setProposalsLoading(false);
    }
  };

  const loadSummary = async (range = summaryRange) => {
    try {
      const params = {};
      if (range === 'month') {
        const now = new Date();
        params.month = now.getMonth() + 1;
        params.year = now.getFullYear();
      }
      const res = await api.get('/admin/summary', { params });
      setSummary(res.data);
    } catch {
      setSummary(null);
    }
  };

  const loadTransactions = async () => {
    setTxLoading(true);
    try {
      const params = {};
      if (filters.month) params.month = filters.month;
      if (filters.year) params.year = filters.year;
      const res = await api.get('/transactions', { params });
      setTxs(res.data);
    } catch {
      showToast('Failed to load transactions', 'error');
    } finally {
      setTxLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const res = await api.get('/admin/users');
      setAccounts(res.data);
    } catch {
      setAccountsMsg({ tone: 'error', text: 'Failed to load accounts' });
    }
  };

  const loadDeletionQueue = async () => {
    try {
      const res = await api.get('/admin/deletion-queue');
      setDeletionQueue(res.data);
    } catch {
      setQueueMsg({ tone: 'error', text: 'Failed to load deletion queue' });
    }
  };

  const loadLots = async () => {
    setLotsLoading(true);
    try {
      const res = await api.get('/lots');
      setLots(res.data);
    } catch {
      setLotMsg('Failed to load lots');
    } finally {
      setLotsLoading(false);
    }
  };

  const loadPerformance = async () => {
    setPerformanceLoading(true);
    try {
      const res = await api.get('/admin/performance');
      setPerformance(res.data);
    } catch (err) {
      setPerformanceMsg(err.response?.data?.message || 'Failed to load performance');
    } finally {
      setPerformanceLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
    loadAccounts();
    loadDeletionQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === 'overview') loadSummary(summaryRange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, summaryRange]);

  useEffect(() => {
    if (tab === 'transactions') loadTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, filters.month, filters.year]);

  useEffect(() => {
    if (tab === 'lots') loadLots();
    if (tab === 'performance') loadPerformance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // ----- Actions -----
  const handleStatusChange = async (id, status) => {
    setDeciding(id);
    try {
      await api.patch(`/proposals/${id}/status`, { status });
      showToast(status === 'APPROVED' ? 'Proposal approved — budget recorded.' : 'Proposal rejected.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update proposal', 'error');
    } finally {
      setDeciding(null);
      loadProposals();
      if (tab === 'overview') loadSummary();
      if (tab === 'transactions') loadTransactions();
    }
  };

  const handleAddLot = async (e) => {
    e.preventDefault();
    setLotMsg('');
    try {
      await api.post('/lots', lotForm);
      setLotForm({ address: '', city_municipality: 'Koronadal City' });
      setAddLotOpen(false);
      showToast('Lot added.');
      loadLots();
    } catch (err) {
      setLotMsg(err.response?.data?.message || 'Failed to add lot');
    }
  };

  const handleDeleteLot = async (lotId, address) => {
    if (!window.confirm(`Delete lot "${address}"? This cannot be undone.`)) return;
    setLotMsg('');
    try {
      await api.delete(`/lots/${lotId}`);
      showToast('Lot deleted.');
      loadLots();
    } catch (err) {
      setLotMsg(err.response?.data?.message || 'Failed to delete lot');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMsg(null);
    setCreating(true);
    try {
      const res = await api.post('/admin/users', userForm);
      setUserMsg({
        tone: 'success',
        text: `Created ${res.data.username} (${res.data.full_name}, ${res.data.designation}) as ${res.data.role}.`,
      });
      setUserForm(EMPTY_USER);
      loadAccounts();
    } catch (err) {
      setUserMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to create user' });
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (u) => {
    if (!window.confirm(`Reset the password for ${u.username} to the default "123"?`)) return;
    setAccountsMsg(null);
    try {
      const res = await api.patch(`/admin/users/${u.id}/reset-password`);
      setAccountsMsg({ tone: 'success', text: res.data?.message || 'Password reset.' });
    } catch (err) {
      setAccountsMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to reset password' });
    }
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount) return;
    setAccountsMsg(null);
    try {
      await api.patch(`/admin/users/${editingAccount.id}`, {
        full_name: editingAccount.full_name,
        designation: editingAccount.designation,
      });
      setAccountsMsg({ tone: 'success', text: 'Account details updated.' });
      setEditingAccount(null);
      loadAccounts();
    } catch (err) {
      setAccountsMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to update account' });
    }
  };

  const handleRequestDelete = async (u) => {
    if (!window.confirm(`Request deletion of ${u.username}? A second admin must approve it.`)) return;
    setQueueMsg(null);
    try {
      await api.post(`/admin/users/${u.id}/delete-request`);
      setQueueMsg({ tone: 'success', text: `Deletion of ${u.username} requested. Waiting for a second admin.` });
      loadDeletionQueue();
    } catch (err) {
      setQueueMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to request deletion' });
    }
  };

  const handleApproveDeletion = async (id) => {
    setQueueMsg(null);
    try {
      const res = await api.patch(`/admin/deletion-queue/${id}/approve`);
      setQueueMsg({ tone: 'success', text: res.data?.message || 'Deletion approved.' });
      loadDeletionQueue();
      loadAccounts();
    } catch (err) {
      setQueueMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to approve deletion' });
    }
  };

  const handleRejectDeletion = async (id) => {
    setQueueMsg(null);
    try {
      const res = await api.patch(`/admin/deletion-queue/${id}/reject`);
      setQueueMsg({ tone: 'success', text: res.data?.message || 'Deletion request rejected.' });
      loadDeletionQueue();
    } catch (err) {
      setQueueMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to reject deletion' });
    }
  };

  const exportLots = () => {
    const headers = ['Address', 'City/Municipality', 'Status', 'Receipt No', 'Amount', 'Buyer', 'Process', 'Applicant Status', 'Recorded By'];
    const rows = lots.map((l) => ({
      Address: l.address,
      'City/Municipality': l.city_municipality,
      Status: l.sale_id ? 'Sold' : 'Available',
      'Receipt No': l.receipt_no || '',
      Amount: l.sale_id ? Number(l.sale_amount) : '',
      Buyer: l.buyer_name || '',
      Process: l.buying_process || '',
      'Applicant Status': l.applicant_status || '',
      'Recorded By': l.sold_by_name || '',
    }));
    downloadCSV(`report-overview-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  const exportTransactions = () => {
    const headers = ['Date', 'Type', 'Amount', 'Description', 'Proposal', 'Proposed By', 'Approved By'];
    const rows = txs.map((t) => ({
      Date: new Date(t.date).toLocaleDateString(),
      Type: t.type,
      Amount: t.amount,
      Description: t.description || '',
      Proposal: t.proposal_title || '',
      'Proposed By': t.proposed_by_name || '',
      'Approved By': t.approved_by_name || '',
    }));
    downloadCSV(`transactions-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  // ----- Derived -----
  const pending = useMemo(() => proposals.filter((p) => p.status === 'PENDING'), [proposals]);
  const filteredProposals = proposalFilter === 'ALL' ? proposals : proposals.filter((p) => p.status === proposalFilter);
  const statusCount = (s) => proposals.filter((p) => p.status === s).length;

  const summaryOf = (list, key) => {
    const row = (list || []).find((r) => r[key.field] === key.value);
    return { count: row?.count || 0, total: row?.total_amount || 0 };
  };
  const sumProposals = (s) => summaryOf(summary?.proposals, { field: 'status', value: s });
  const sumTx = (t) => summaryOf(summary?.transactions, { field: 'type', value: t });
  const txTotals = txs.reduce((acc, t) => ({ ...acc, [t.type]: (acc[t.type] || 0) + Number(t.amount || 0) }), {});

  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear - 3; y <= currentYear + 1; y++) years.push(String(y));

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'proposals', label: 'Budget Proposals', icon: 'proposals', badge: pending.length },
    { id: 'transactions', label: 'Transactions', icon: 'transactions' },
    { id: 'lots', label: 'Report Overview', icon: 'map' },
    { id: 'performance', label: 'Best Performing', icon: 'trophy' },
    { id: 'accounts', label: 'Accounts', icon: 'users', badge: deletionQueue.length },
    { id: 'create', label: 'Create Account', icon: 'userPlus' },
  ];

  const decisionButtons = (p) => (
    <div className="button-group">
      <button
        type="button"
        className="success small"
        disabled={deciding === p.id}
        onClick={() => handleStatusChange(p.id, 'APPROVED')}
      >
        <Icon name="check" size={16} /> Approve
      </button>
      <button
        type="button"
        className="danger small"
        disabled={deciding === p.id}
        onClick={() => handleStatusChange(p.id, 'REJECTED')}
      >
        <Icon name="x" size={16} /> Reject
      </button>
    </div>
  );

  return (
    <AppLayout navItems={navItems} active={tab} onNavigate={setTab}>
      {toast && (
        <div className={`toast${toast.tone === 'error' ? ' toast-error' : ''}`} role="status">
          <Icon name={toast.tone === 'error' ? 'x' : 'check'} size={18} /> {toast.text}
        </div>
      )}

      {tab === 'overview' && (
        <>
          <PageHeader description="A snapshot of proposals and money movement.">
            <Segmented
              label="Summary range"
              value={summaryRange}
              onChange={setSummaryRange}
              options={[
                { value: 'month', label: 'This month' },
                { value: 'all', label: 'All time' },
              ]}
            />
          </PageHeader>

          <div className="stat-grid">
            <StatCard icon="clock" tone="warning" label="Pending proposals" value={sumProposals('PENDING').count} sub={peso(sumProposals('PENDING').total)} />
            <StatCard icon="check" tone="success" label="Approved" value={sumProposals('APPROVED').count} sub={peso(sumProposals('APPROVED').total)} />
            <StatCard icon="x" tone="danger" label="Rejected" value={sumProposals('REJECTED').count} sub={peso(sumProposals('REJECTED').total)} />
          </div>
          <div className="stat-grid">
            <StatCard icon="coins" tone="info" label="Budget released" value={peso(sumTx('BUDGET').total)} sub={`${sumTx('BUDGET').count} transactions`} />
            <StatCard icon="trendDown" tone="danger" label="Expenses" value={peso(sumTx('EXPENSE').total)} sub={`${sumTx('EXPENSE').count} transactions`} />
            <StatCard icon="trendUp" tone="success" label="Income" value={peso(sumTx('INCOME').total)} sub={`${sumTx('INCOME').count} transactions`} />
          </div>

          <div className="two-col">
            <section className="card">
              <div className="card-header">
                <h2>Waiting for your decision</h2>
                {pending.length > 0 && (
                  <button type="button" className="link-btn" onClick={() => { setProposalFilter('PENDING'); setTab('proposals'); }}>
                    View all
                  </button>
                )}
              </div>
              {pending.length === 0 ? (
                <EmptyState icon="check" title="All caught up">No proposals are waiting for approval.</EmptyState>
              ) : (
                <ul className="list">
                  {pending.slice(0, 5).map((p) => (
                    <li key={p.id} className="list-item">
                      <div className="list-main">
                        <strong>{p.employee_full_name || p.employee_username}</strong>
                        <span className="muted">
                          {p.category || 'Uncategorized'} · needed {formatDate(p.use_date)}
                        </span>
                        {p.description && <span className="list-desc">{p.description}</span>}
                      </div>
                      <div className="list-side">
                        <strong className="cell-num">{peso(p.amount)}</strong>
                        {decisionButtons(p)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <div className="card-header">
                <h2>Account requests</h2>
                <button type="button" className="link-btn" onClick={() => setTab('accounts')}>Manage</button>
              </div>
              <div className="mini-stats">
                <div><span className="muted">Active accounts</span><strong>{accounts.length}</strong></div>
                <div><span className="muted">Employees</span><strong>{accounts.filter((a) => a.role === 'employee').length}</strong></div>
                <div><span className="muted">Pending deletions</span><strong>{deletionQueue.length}</strong></div>
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'proposals' && (
        <>
          <PageHeader description="Review requests from employees. Approving records a budget transaction.">
            <Segmented
              label="Filter proposals by status"
              value={proposalFilter}
              onChange={setProposalFilter}
              options={[
                { value: 'ALL', label: `All (${proposals.length})` },
                { value: 'PENDING', label: `Pending (${statusCount('PENDING')})` },
                { value: 'APPROVED', label: `Approved (${statusCount('APPROVED')})` },
                { value: 'REJECTED', label: `Rejected (${statusCount('REJECTED')})` },
              ]}
            />
          </PageHeader>
          <section className="card">
            {proposalsLoading && proposals.length === 0 ? (
              <Loading />
            ) : filteredProposals.length === 0 ? (
              <EmptyState icon="proposals" title="Nothing here">No proposals match this filter.</EmptyState>
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Date needed</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProposals.map((p) => (
                    <tr key={p.id}>
                      <td className="cell-strong">
                        {p.employee_full_name || p.employee_username}
                        <span className="cell-sub">{p.employee_designation || '—'}</span>
                      </td>
                      <td>{p.title}</td>
                      <td>{p.category || '—'}</td>
                      <td>{formatDate(p.use_date)}</td>
                      <td className="cell-num">{peso(p.amount)}</td>
                      <td><StatusPill status={p.status} /></td>
                      <td className="cell-actions">
                        {p.status === 'PENDING' ? decisionButtons(p) : <span className="muted">Decided {formatDate(p.decided_at)}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>
        </>
      )}

      {tab === 'transactions' && (
        <>
          <PageHeader description="All budget, expense and income entries. Filter by month and year.">
            <button type="button" className="secondary" onClick={exportTransactions} disabled={txs.length === 0}>
              <Icon name="download" size={18} /> Export to Excel
            </button>
          </PageHeader>

          <section className="card filter-bar">
            <label>
              Month
              <select value={filters.month} onChange={(e) => setFilters({ ...filters, month: e.target.value })}>
                <option value="">Any month</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </label>
            <label>
              Year
              <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })}>
                <option value="">Any year</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>
            {(filters.month || filters.year) && (
              <button type="button" className="link-btn" onClick={() => setFilters({ month: '', year: '' })}>
                Clear filters
              </button>
            )}
          </section>

          <div className="stat-grid">
            <StatCard icon="coins" tone="info" label="Budget" value={peso(txTotals.BUDGET)} />
            <StatCard icon="trendDown" tone="danger" label="Expense" value={peso(txTotals.EXPENSE)} />
            <StatCard icon="trendUp" tone="success" label="Income" value={peso(txTotals.INCOME)} />
          </div>

          <section className="card">
            {txLoading && txs.length === 0 ? (
              <Loading />
            ) : txs.length === 0 ? (
              <EmptyState icon="transactions" title="No transactions">Nothing recorded for the selected period.</EmptyState>
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Proposed by</th>
                    <th>Approved by</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id}>
                      <td className="cell-strong">{formatDate(t.date)}</td>
                      <td><span className={`type-pill type-${t.type.toLowerCase()}`}>{t.type}</span></td>
                      <td className="cell-num">{peso(t.amount)}</td>
                      <td>{t.description || '—'}</td>
                      <td>{t.proposed_by_name || '—'}</td>
                      <td>{t.approved_by_name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>
        </>
      )}

      {tab === 'lots' && (
        <>
          <PageHeader description="All lots across areas. Sold lots show their sale details.">
            <Segmented
              label="Lot view"
              value={lotViewMode}
              onChange={setLotViewMode}
              options={[
                { value: 'grid', label: 'Grid', icon: 'grid' },
                { value: 'table', label: 'Table', icon: 'table' },
              ]}
            />
            <button type="button" className="secondary" onClick={exportLots} disabled={lots.length === 0}>
              <Icon name="download" size={18} /> Export
            </button>
            <button type="button" onClick={() => { setLotMsg(''); setAddLotOpen(true); }}>
              <Icon name="plus" size={18} /> Add lot
            </button>
          </PageHeader>

          <div className="stat-grid">
            <StatCard icon="map" tone="info" label="Total lots" value={lots.length} />
            <StatCard icon="check" tone="success" label="Sold" value={lots.filter((l) => l.sale_id).length} sub={peso(lots.reduce((a, l) => a + Number(l.sale_amount || 0), 0))} />
            <StatCard icon="clock" tone="warning" label="Available" value={lots.filter((l) => !l.sale_id).length} />
          </div>

          <Notice onClose={() => setLotMsg('')}>{!addLotOpen && lotMsg}</Notice>
          {lotsLoading && lots.length === 0 ? (
            <Loading label="Loading lots…" />
          ) : (
            <LotList
              lots={lots}
              viewMode={lotViewMode}
              showRecordedBy
              emptyText="Add your first lot to start tracking sales."
              renderAction={(lot) => (
                <button
                  type="button"
                  className="icon-btn danger-icon"
                  onClick={(e) => { e.stopPropagation(); handleDeleteLot(lot.id, lot.address); }}
                  aria-label={`Delete lot ${lot.address}`}
                  title="Delete lot"
                >
                  <Icon name="trash" size={18} />
                </button>
              )}
            />
          )}
        </>
      )}

      {tab === 'performance' && (
        <>
          <PageHeader description="Ranked by lots sold, then approved expense, then clients handled." />
          <Notice onClose={() => setPerformanceMsg('')}>{performanceMsg}</Notice>
          {performanceLoading && performance.length === 0 ? (
            <Loading />
          ) : performance.length === 0 ? (
            <EmptyState icon="trophy" title="No employee data yet" />
          ) : (
            <>
              <div className="podium">
                {performance.slice(0, 3).map((emp, idx) => (
                  <div key={emp.id} className={`podium-card rank-${idx + 1}`}>
                    <span className="podium-rank">#{idx + 1}</span>
                    <strong>{emp.full_name || emp.username}</strong>
                    <span className="muted">{emp.designation || '—'}</span>
                    <div className="podium-stats">
                      <div><strong>{emp.total_lots_sold ?? 0}</strong><span>lots sold</span></div>
                      <div><strong>{emp.clients_handled ?? 0}</strong><span>clients</span></div>
                    </div>
                  </div>
                ))}
              </div>
              <section className="card">
                <ResponsiveTable>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Employee</th>
                      <th>Designation</th>
                      <th>Lots sold</th>
                      <th>Total expense</th>
                      <th>Clients handled</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performance.map((emp, idx) => (
                      <tr key={emp.id} className={idx === 0 ? 'row-success' : ''}>
                        <td className="cell-strong">#{idx + 1}</td>
                        <td>{emp.full_name || emp.username}</td>
                        <td>{emp.designation || '—'}</td>
                        <td>{emp.total_lots_sold ?? 0}</td>
                        <td className="cell-num">{peso(emp.total_expense)}</td>
                        <td>{emp.clients_handled ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </ResponsiveTable>
              </section>
            </>
          )}
        </>
      )}

      {tab === 'accounts' && (
        <>
          <PageHeader description="Manage who can sign in. Deleting an account needs approval from a second admin.">
            <button type="button" onClick={() => setTab('create')}>
              <Icon name="userPlus" size={18} /> New account
            </button>
          </PageHeader>

          {accountsMsg && <Notice tone={accountsMsg.tone} onClose={() => setAccountsMsg(null)}>{accountsMsg.text}</Notice>}
          <section className="card">
            <div className="card-header">
              <h2>Registered accounts</h2>
              <span className="muted">{accounts.length} active</span>
            </div>
            {accounts.length === 0 ? (
              <EmptyState icon="users" title="No accounts found" />
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Designation</th>
                    <th>Type</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((u) => (
                    <tr key={u.id}>
                      <td className="cell-strong">
                        <span className="person">
                          <Avatar name={u.full_name || u.username} src={u.avatar} size="sm" />
                          {u.full_name || '—'}
                        </span>
                      </td>
                      <td>@{u.username}</td>
                      <td>{u.designation || '—'}</td>
                      <td>
                        <span className={`type-pill ${u.role === 'admin' ? 'type-admin' : 'type-employee'}`}>
                          {u.role === 'admin' ? 'Admin' : 'Employee'}
                        </span>
                      </td>
                      <td className="cell-actions">
                        <div className="button-group">
                          <button
                            type="button"
                            className="secondary small"
                            onClick={() => setEditingAccount({ id: u.id, username: u.username, full_name: u.full_name || '', designation: u.designation || 'Koronadal' })}
                          >
                            <Icon name="edit" size={16} /> Edit
                          </button>
                          <button type="button" className="secondary small" onClick={() => handleResetPassword(u)}>
                            <Icon name="key" size={16} /> Reset password
                          </button>
                          <button type="button" className="danger small" onClick={() => handleRequestDelete(u)}>
                            <Icon name="trash" size={16} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Deletion queue</h2>
              <span className="muted">Requires a second admin</span>
            </div>
            {queueMsg && <Notice tone={queueMsg.tone} onClose={() => setQueueMsg(null)}>{queueMsg.text}</Notice>}
            {deletionQueue.length === 0 ? (
              <EmptyState icon="check" title="No pending deletions" />
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Designation</th>
                    <th>Requested by</th>
                    <th>Requested at</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deletionQueue.map((r) => (
                    <tr key={r.id}>
                      <td className="cell-strong">
                        {r.user_full_name || r.user_username}
                        <span className="cell-sub">@{r.user_username}</span>
                      </td>
                      <td>{r.user_designation || '—'}</td>
                      <td>@{r.requested_by_username}</td>
                      <td>{formatDateTime(r.created_at)}</td>
                      <td className="cell-actions">
                        <div className="button-group">
                          <button type="button" className="danger small" onClick={() => handleApproveDeletion(r.id)}>
                            Approve delete
                          </button>
                          <button type="button" className="secondary small" onClick={() => handleRejectDeletion(r.id)}>
                            Keep account
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>
        </>
      )}

      {tab === 'create' && (
        <>
          <PageHeader description="Add an employee or another admin. They can change their password after signing in." />
          <section className="card narrow">
            <form className="form" onSubmit={handleCreateUser}>
              <div className="form-row">
                <label>
                  Full name
                  <input type="text" value={userForm.full_name} onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })} required />
                </label>
                <label>
                  Username
                  <input
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    required
                  />
                </label>
              </div>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  required
                />
              </label>
              <div className="form-row">
                <label>
                  Designation
                  <select value={userForm.designation} onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })} required>
                    <option value="Koronadal">Koronadal</option>
                    <option value="Surallah">Surallah</option>
                  </select>
                </label>
                <label>
                  Role
                  <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
              </div>
              {userMsg && <Notice tone={userMsg.tone}>{userMsg.text}</Notice>}
              <div className="form-actions">
                <button type="submit" disabled={creating}>
                  <Icon name="userPlus" size={18} /> {creating ? 'Creating…' : 'Create account'}
                </button>
              </div>
            </form>
          </section>
        </>
      )}

      {editingAccount && (
        <Modal title={`Edit @${editingAccount.username}`} onClose={() => setEditingAccount(null)}>
          <form className="form" onSubmit={handleUpdateAccount}>
            <label>
              Full name
              <input
                type="text"
                value={editingAccount.full_name}
                onChange={(e) => setEditingAccount({ ...editingAccount, full_name: e.target.value })}
                required
              />
            </label>
            <label>
              Designation
              <select
                value={editingAccount.designation}
                onChange={(e) => setEditingAccount({ ...editingAccount, designation: e.target.value })}
                required
              >
                <option value="Koronadal">Koronadal</option>
                <option value="Surallah">Surallah</option>
              </select>
            </label>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setEditingAccount(null)}>Cancel</button>
              <button type="submit">Save changes</button>
            </div>
          </form>
        </Modal>
      )}

      {addLotOpen && (
        <Modal title="Add lot" onClose={() => setAddLotOpen(false)}>
          <form className="form" onSubmit={handleAddLot}>
            <label>
              Address
              <input type="text" value={lotForm.address} onChange={(e) => setLotForm({ ...lotForm, address: e.target.value })} required />
            </label>
            <label>
              City / Municipality
              <select value={lotForm.city_municipality} onChange={(e) => setLotForm({ ...lotForm, city_municipality: e.target.value })} required>
                <option value="Koronadal City">Koronadal City</option>
                <option value="Surallah">Surallah</option>
              </select>
            </label>
            <Notice>{lotMsg}</Notice>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setAddLotOpen(false)}>Cancel</button>
              <button type="submit">Add lot</button>
            </div>
          </form>
        </Modal>
      )}
    </AppLayout>
  );
}
