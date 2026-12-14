import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api';
import ImpactPanel from './ImpactPanel.jsx';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');

  const load = () => {
    api(`/admin/users${role ? `?role=${role}` : ''}`).then(setUsers);
    api(`/admin/donations${status ? `?status=${status}` : ''}`).then(setDonations);
  };
  useEffect(load, [role, status]);

  const toggle = async (id) => {
    await api(`/admin/users/${id}/toggle`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="grid">
      <ImpactPanel scope="public" />

      <div className="card wide">
        <h3>
          Users{' '}
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">all</option>
            <option value="donor">donors</option>
            <option value="ngo">NGOs</option>
            <option value="admin">admins</option>
          </select>
        </h3>
        <table>
          <thead><tr><th>Name</th><th>Organisation</th><th>Role</th><th>City</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}<br /><small>{u.email}</small></td>
                <td>{u.organisation}</td>
                <td>{u.role}</td>
                <td>{u.city}</td>
                <td>{u.isActive ? 'active' : 'disabled'}</td>
                <td>{u.role !== 'admin' && <button className="ghost" onClick={() => toggle(u._id)}>{u.isActive ? 'Disable' : 'Enable'}</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card wide">
        <h3>
          Donations{' '}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">all</option>
            {['available', 'claimed', 'collected', 'expired', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </h3>
        <table>
          <thead><tr><th>Food</th><th>Donor</th><th>NGO</th><th>Meals</th><th>Created</th><th>Status</th></tr></thead>
          <tbody>
            {donations.map((d) => (
              <tr key={d._id}>
                <td>{d.title}</td>
                <td>{d.donor?.organisation || d.donor?.name}</td>
                <td>{d.claimedBy ? d.claimedBy.organisation || d.claimedBy.name : '—'}</td>
                <td>{d.meals}</td>
                <td>{fmtDate(d.createdAt)}</td>
                <td><span className={`pill ${d.status}`}>{d.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
