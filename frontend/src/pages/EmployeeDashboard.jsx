import { useEffect, useMemo, useState } from 'react';
import { useApi, useAuth } from '../lib/context';
import { PROPOSAL_CATEGORIES, formatDate, peso } from '../lib/utils';
import AppLayout from '../components/AppLayout';
import Icon from '../components/Icon';
import LotList from '../components/LotList';
import {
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

const EMPTY_PROPOSAL = { description: '', amount: '', category: 'Transportation', use_date: '' };
const EMPTY_REMITTANCE = { collection: '', amount: '', date: '', receipt_no: '' };
const EMPTY_SALE = {
  receipt_no: '',
  amount: '',
  buyer_name: '',
  remarks: '',
  buying_process: 'Full cash',
  applicant_status: 'New applicant',
};

export default function EmployeeDashboard() {
  const api = useApi();
  const { user } = useAuth();
  const [empTab, setEmpTab] = useState('proposals');

  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PROPOSAL);
  const [formError, setFormError] = useState('');

  const [lots, setLots] = useState([]);
  const [lotsLoading, setLotsLoading] = useState(false);
  const [lotViewMode, setLotViewMode] = useState('grid');
  const [saleModalLot, setSaleModalLot] = useState(null);
  const [saleForm, setSaleForm] = useState(EMPTY_SALE);
  const [saleError, setSaleError] = useState('');

  const [remittances, setRemittances] = useState([]);
  const [remittancesLoading, setRemittancesLoading] = useState(false);
  const [remittanceFormOpen, setRemittanceFormOpen] = useState(false);
  const [remittanceForm, setRemittanceForm] = useState(EMPTY_REMITTANCE);
  const [remittanceError, setRemittanceError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const loadProposals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/proposals');
      setProposals(res.data);
    } catch {
      setError('Failed to load proposals');
    } finally {
      setLoading(false);
    }
  };

  const loadLots = async () => {
    setLotsLoading(true);
    try {
      const res = await api.get('/lots');
      setLots(res.data);
    } catch {
      setError('Failed to load lots');
    } finally {
      setLotsLoading(false);
    }
  };

  const loadRemittances = async () => {
    setRemittancesLoading(true);
    try {
      const res = await api.get('/remittances');
      setRemittances(res.data);
    } catch {
      setError('Failed to load remittances');
    } finally {
      setRemittancesLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setError('');
    if (empTab === 'lots') loadLots();
    if (empTab === 'remittances') loadRemittances();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empTab]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/proposals', { ...form, amount: parseFloat(form.amount) });
      setForm(EMPTY_PROPOSAL);
      setFormOpen(false);
      setToast('Proposal submitted for approval.');
      loadProposals();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create proposal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRemittance = async (e) => {
    e.preventDefault();
    setRemittanceError('');
    setSubmitting(true);
    try {
      await api.post('/remittances', remittanceForm);
      setRemittanceFormOpen(false);
      setRemittanceForm(EMPTY_REMITTANCE);
      setToast('Remittance recorded.');
      if (empTab === 'remittances') loadRemittances();
    } catch (err) {
      setRemittanceError(err.response?.data?.message || 'Failed to create remittance');
    } finally {
      setSubmitting(false);
    }
  };

  const openSaleModal = (lot) => {
    setSaleModalLot(lot);
    setSaleForm(EMPTY_SALE);
    setSaleError('');
  };

  const handleMarkSold = async (e) => {
    e.preventDefault();
    if (!saleModalLot) return;
    setSaleError('');
    setSubmitting(true);
    try {
      await api.post(`/lots/${saleModalLot.id}/sale`, { ...saleForm, amount: parseFloat(saleForm.amount) });
      setSaleModalLot(null);
      setToast('Sale recorded.');
      loadLots();
    } catch (err) {
      setSaleError(err.response?.data?.message || 'Failed to record sale');
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const by = (s) => proposals.filter((p) => p.status === s);
    const sum = (arr) => arr.reduce((acc, p) => acc + Number(p.amount || 0), 0);
    return {
      pending: by('PENDING'),
      approved: by('APPROVED'),
      rejected: by('REJECTED'),
      sum,
    };
  }, [proposals]);

  const remittanceTotal = remittances.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const soldCount = lots.filter((l) => l.sale_id).length;

  const navItems = [
    { id: 'proposals', label: 'Budget Proposals', icon: 'proposals', badge: stats.pending.length },
    { id: 'remittances', label: 'Remittances', icon: 'wallet' },
    { id: 'lots', label: 'Report Overview', icon: 'map' },
  ];

  return (
    <AppLayout navItems={navItems} active={empTab} onNavigate={setEmpTab}>
      {toast && <div className="toast" role="status"><Icon name="check" size={18} /> {toast}</div>}

      {empTab === 'proposals' && (
        <>
          <PageHeader description="Request funds and follow each proposal until it's decided.">
            <button type="button" className="secondary" onClick={() => setRemittanceFormOpen(true)}>
              <Icon name="wallet" size={18} /> Add remittance
            </button>
            <button type="button" onClick={() => { setFormError(''); setFormOpen(true); }}>
              <Icon name="plus" size={18} /> New proposal
            </button>
          </PageHeader>

          <div className="stat-grid">
            <StatCard icon="clock" tone="warning" label="Pending" value={stats.pending.length} sub={peso(stats.sum(stats.pending))} />
            <StatCard icon="check" tone="success" label="Approved" value={stats.approved.length} sub={peso(stats.sum(stats.approved))} />
            <StatCard icon="x" tone="danger" label="Rejected" value={stats.rejected.length} sub={peso(stats.sum(stats.rejected))} />
          </div>

          <Notice onClose={() => setError('')}>{error}</Notice>
          <section className="card">
            <div className="card-header">
              <h2>Your proposals</h2>
              <span className="muted">{proposals.length} total</span>
            </div>
            {loading ? (
              <Loading />
            ) : proposals.length === 0 ? (
              <EmptyState icon="proposals" title="No proposals yet">
                Create your first budget proposal to get started.
              </EmptyState>
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Date needed</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {proposals.map((p) => (
                    <tr key={p.id}>
                      <td className="cell-strong">{formatDate(p.use_date)}</td>
                      <td>{p.description || <span className="muted">—</span>}</td>
                      <td>{p.category || '—'}</td>
                      <td className="cell-num">{peso(p.amount)}</td>
                      <td><StatusPill status={p.status} /></td>
                      <td>{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>
        </>
      )}

      {empTab === 'remittances' && (
        <>
          <PageHeader description="Collections you've remitted, newest first.">
            <button type="button" onClick={() => { setRemittanceError(''); setRemittanceFormOpen(true); }}>
              <Icon name="plus" size={18} /> Add remittance
            </button>
          </PageHeader>

          <div className="stat-grid">
            <StatCard icon="wallet" tone="info" label="Records" value={remittances.length} />
            <StatCard icon="coins" tone="success" label="Total remitted" value={peso(remittanceTotal)} />
          </div>

          <Notice onClose={() => setError('')}>{error}</Notice>
          <section className="card">
            <div className="card-header">
              <h2>Collection records</h2>
            </div>
            {remittancesLoading ? (
              <Loading />
            ) : remittances.length === 0 ? (
              <EmptyState icon="wallet" title="No remittances yet">
                Tap “Add remittance” to record your first collection.
              </EmptyState>
            ) : (
              <ResponsiveTable>
                <thead>
                  <tr>
                    <th>Collection</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Receipt #</th>
                    <th>Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {remittances.map((r) => (
                    <tr key={r.id}>
                      <td className="cell-strong">{r.collection}</td>
                      <td className="cell-num">{peso(r.amount)}</td>
                      <td>{formatDate(r.date)}</td>
                      <td>{r.receipt_no}</td>
                      <td>{formatDate(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
          </section>
        </>
      )}

      {empTab === 'lots' && (
        <>
          <PageHeader
            description={`Lots in your area (${user?.user?.designation || '—'}). Tap an available lot to record a sale.`}
          >
            <Segmented
              label="Lot view"
              value={lotViewMode}
              onChange={setLotViewMode}
              options={[
                { value: 'grid', label: 'Grid', icon: 'grid' },
                { value: 'table', label: 'Table', icon: 'table' },
              ]}
            />
          </PageHeader>

          <div className="stat-grid">
            <StatCard icon="map" tone="info" label="Lots in area" value={lots.length} />
            <StatCard icon="check" tone="success" label="Sold" value={soldCount} />
            <StatCard icon="clock" tone="warning" label="Available" value={lots.length - soldCount} />
          </div>

          <Notice onClose={() => setError('')}>{error}</Notice>
          {lotsLoading ? (
            <Loading label="Loading lots…" />
          ) : (
            <LotList
              lots={lots}
              viewMode={lotViewMode}
              onSelect={openSaleModal}
              emptyText="No lots in your area yet."
              renderAction={(lot) =>
                lotViewMode === 'table' && !lot.sale_id ? (
                  <button type="button" className="secondary small" onClick={() => openSaleModal(lot)}>
                    Mark sold
                  </button>
                ) : null
              }
            />
          )}
        </>
      )}

      {/* Dialogs live outside the pages so they open from anywhere */}
      {formOpen && (
        <Modal title="New budget proposal" onClose={() => setFormOpen(false)}>
          <form className="form" onSubmit={handleCreate}>
            <label>
              Description
              <textarea
                value={form.description}
                placeholder="What are the funds for?"
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
            <div className="form-row">
              <label>
                Amount (₱)
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </label>
              <label>
                Category
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                  {PROPOSAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Date when funds will be used
              <input type="date" value={form.use_date} onChange={(e) => setForm({ ...form, use_date: e.target.value })} required />
            </label>
            <Notice>{formError}</Notice>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit proposal'}</button>
            </div>
          </form>
        </Modal>
      )}

      {remittanceFormOpen && (
        <Modal title="Add remittance" onClose={() => setRemittanceFormOpen(false)}>
          <form className="form" onSubmit={handleCreateRemittance}>
            <label>
              Collection
              <input
                type="text"
                value={remittanceForm.collection}
                onChange={(e) => setRemittanceForm({ ...remittanceForm, collection: e.target.value })}
                required
              />
            </label>
            <div className="form-row">
              <label>
                Amount (₱)
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={remittanceForm.amount}
                  onChange={(e) => setRemittanceForm({ ...remittanceForm, amount: e.target.value })}
                  required
                />
              </label>
              <label>
                Date
                <input
                  type="date"
                  value={remittanceForm.date}
                  onChange={(e) => setRemittanceForm({ ...remittanceForm, date: e.target.value })}
                  required
                />
              </label>
            </div>
            <label>
              Receipt #
              <input
                type="text"
                value={remittanceForm.receipt_no}
                onChange={(e) => setRemittanceForm({ ...remittanceForm, receipt_no: e.target.value })}
                required
              />
            </label>
            <Notice>{remittanceError}</Notice>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setRemittanceFormOpen(false)}>Cancel</button>
              <button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save remittance'}</button>
            </div>
          </form>
        </Modal>
      )}

      {saleModalLot && (
        <Modal title={`Record sale · ${saleModalLot.address}`} onClose={() => setSaleModalLot(null)}>
          <form className="form" onSubmit={handleMarkSold}>
            <div className="form-row">
              <label>
                Receipt #
                <input type="text" value={saleForm.receipt_no} onChange={(e) => setSaleForm({ ...saleForm, receipt_no: e.target.value })} required />
              </label>
              <label>
                Amount (₱)
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={saleForm.amount}
                  onChange={(e) => setSaleForm({ ...saleForm, amount: e.target.value })}
                  required
                />
              </label>
            </div>
            <label>
              Buyer&apos;s name
              <input type="text" value={saleForm.buyer_name} onChange={(e) => setSaleForm({ ...saleForm, buyer_name: e.target.value })} required />
            </label>
            <label>
              Remarks (optional)
              <input type="text" value={saleForm.remarks} onChange={(e) => setSaleForm({ ...saleForm, remarks: e.target.value })} />
            </label>
            <label>
              Buying process
              <select value={saleForm.buying_process} onChange={(e) => setSaleForm({ ...saleForm, buying_process: e.target.value })} required>
                <option value="Full cash">Full cash</option>
                <option value="Reservation fee">Reservation fee (pending down payment balance)</option>
                <option value="Reservation fee & down payment">Reservation fee &amp; down payment (monthly payment)</option>
              </select>
            </label>
            <label>
              Status
              <select value={saleForm.applicant_status} onChange={(e) => setSaleForm({ ...saleForm, applicant_status: e.target.value })} required>
                <option value="New applicant">New applicant</option>
                <option value="Member">Member</option>
              </select>
            </label>
            <Notice>{saleError}</Notice>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setSaleModalLot(null)}>Cancel</button>
              <button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save sale'}</button>
            </div>
          </form>
        </Modal>
      )}
    </AppLayout>
  );
}
