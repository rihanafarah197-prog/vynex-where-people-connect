import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { adminCenterApi } from '../../services/api.js';
import { PlusIcon, XIcon } from '../../components/Icons.jsx';

export default function AdminOrganizations() {
  const [orgs, setOrgs] = useState([]);
  const [maxOrgs, setMaxOrgs] = useState(5);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', domain: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await adminCenterApi.organizations();
      setOrgs(res.organizations || []);
      setMaxOrgs(res.maxOrganizations || 5);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await adminCenterApi.createOrganization(form);
      setNotice(res.message);
      setShowAdd(false);
      setForm({ name: '', domain: '' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(org) {
    setError('');
    setNotice('');
    try {
      const res = await adminCenterApi.toggleOrganization(org.id, !org.active);
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeCount = orgs.filter((o) => o.active).length;

  return (
    <AdminLayout>
      <header className="ac-page-head">
        <div>
          <div className="ac-breadcrumb">Admin Center / Organizations</div>
          <h1>Approved Organizations</h1>
          <p>Only employees whose email matches an active organization domain can generate temporary passwords and sign in (up to {maxOrgs} organizations).</p>
        </div>
        <button
          type="button"
          className="ac-btn primary"
          disabled={orgs.length >= maxOrgs}
          onClick={() => setShowAdd(true)}
          title={orgs.length >= maxOrgs ? `Maximum ${maxOrgs} organizations reached` : 'Add organization'}
        >
          <PlusIcon size={15} />
          <span>Add organization</span>
        </button>
      </header>

      {notice && <div className="ac-banner success"><span>{notice}</span></div>}
      {error && <div className="ac-banner error"><span>{error}</span></div>}

      <section className="ac-kpi-grid">
        <article className="ac-kpi"><span>Registered</span><strong>{orgs.length} / {maxOrgs}</strong><small className="muted">Maximum 5 organizations</small></article>
        <article className="ac-kpi"><span>Active domains</span><strong>{activeCount}</strong><small>Accepting onboarding</small></article>
        <article className="ac-kpi"><span>Disabled domains</span><strong>{orgs.length - activeCount}</strong><small className="muted">Blocked from access</small></article>
        <article className="ac-kpi"><span>Total users</span><strong>{orgs.reduce((s, o) => s + (o.userCount || 0), 0)}</strong><small className="muted">Across all orgs</small></article>
      </section>

      <section className="ac-panel">
        <div className="ac-table-wrap">
          <table className="ac-table">
            <thead>
              <tr>
                <th>Organization</th>
                <th>Approved Domain</th>
                <th>Users</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orgs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#7684a0', padding: 24 }}>
                    No organizations registered yet. Add your first domain (e.g. v.inc.com).
                  </td>
                </tr>
              ) : (
                orgs.map((org) => (
                  <tr key={org.id}>
                    <td><strong>{org.name}</strong></td>
                    <td><code>@{org.domain}</code></td>
                    <td>{org.userCount || 0}</td>
                    <td>
                      <span className={`ac-chip ${org.active ? 'green' : 'red'}`}>
                        {org.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`ac-btn sm ${org.active ? 'danger' : 'success'}`}
                        onClick={() => handleToggle(org)}
                      >
                        {org.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showAdd && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <h2>Register organization domain</h2>
                <p>Allow employees with this email domain to onboard via 24-hour temporary passwords.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setShowAdd(false)}><XIcon size={16} /></button>
            </div>
            <form onSubmit={handleAdd} className="modal-form">
              <label className="ac-field">
                <span>Organization name</span>
                <input required placeholder="e.g. V.Inc" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="ac-field">
                <span>Email domain</span>
                <input required placeholder="e.g. v.inc.com" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
              </label>
              <div className="modal-actions">
                <button type="button" className="ac-btn" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="ac-btn primary" disabled={busy}>{busy ? 'Saving…' : 'Register domain'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
