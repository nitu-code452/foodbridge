import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api';
import ImpactPanel from './ImpactPanel.jsx';

export default function NgoDashboard() {
  const [filters, setFilters] = useState({ q: '', foodType: '', radiusKm: '10', minMeals: '' });
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [otp, setOtp] = useState({});
  const [msg, setMsg] = useState('');
  const [tick, setTick] = useState(0);
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const search = () => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
    api(`/donations?${qs}`).then(setAvailable).catch((e) => setMsg(e.message));
  };
  const loadMine = () => {
    api('/donations/mine').then(setMine);
    setTick((t) => t + 1);
  };

  useEffect(() => {
    search();
    loadMine();
  }, []);

  const act = async (fn) => {
    setMsg('');
    try {
      const r = await fn();
      setMsg(r.message || 'Done');
      search();
      loadMine();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="grid">
      <div className="card wide">
        <h3>Find food near you</h3>
        <div className="row">
          <input placeholder="Search (biryani, bread, Sector 15…)" value={filters.q} onChange={set('q')} />
          <select value={filters.foodType} onChange={set('foodType')}>
            <option value="">All types</option>
            {['veg', 'non-veg', 'bakery', 'raw', 'packaged', 'other'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input type="number" placeholder="Min meals" value={filters.minMeals} onChange={set('minMeals')} />
          <input type="number" placeholder="Radius km" value={filters.radiusKm} onChange={set('radiusKm')} />
          <button onClick={search}>Search</button>
        </div>
        {msg && <p className="muted">{msg}</p>}
        <table>
          <thead>
            <tr><th>Food</th><th>Donor</th><th>Meals</th><th>Distance</th><th>Expires</th><th></th></tr>
          </thead>
          <tbody>
            {available.map((d) => (
              <tr key={d._id}>
                <td>{d.title} <small className="pill">{d.foodType}</small></td>
                <td>{d.donor?.organisation || d.donor?.name}</td>
                <td>{d.meals}</td>
                <td>{d.distanceKm != null ? `${d.distanceKm} km` : '—'}</td>
                <td>{fmtDate(d.expiresAt)}</td>
                <td><button onClick={() => act(() => api(`/donations/${d._id}/claim`, { method: 'POST' }))}>Claim</button></td>
              </tr>
            ))}
            {available.length === 0 && (
              <tr><td colSpan="6" className="muted">No available food matches your filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card wide">
        <h3>My pickups</h3>
        <table>
          <thead>
            <tr><th>Food</th><th>Pickup from</th><th>Status</th><th>Verify pickup</th></tr>
          </thead>
          <tbody>
            {mine.map((d) => (
              <tr key={d._id}>
                <td>{d.title} ({d.meals} meals)</td>
                <td>{d.pickupAddress}<br /><small>{d.donor?.organisation || d.donor?.name} {d.donor?.phone}</small></td>
                <td><span className={`pill ${d.status}`}>{d.status}</span></td>
                <td>
                  {d.status === 'claimed' && (
                    <div className="row">
                      <input placeholder="OTP from donor" value={otp[d._id] || ''} onChange={(e) => setOtp({ ...otp, [d._id]: e.target.value })} />
                      <button onClick={() => act(() => api(`/donations/${d._id}/verify-pickup`, { method: 'POST', body: { otp: otp[d._id] } }))}>Verify</button>
                      <button className="ghost" onClick={() => act(() => api(`/donations/${d._id}/release`, { method: 'POST' }))}>Release</button>
                    </div>
                  )}
                  {d.status === 'collected' && <small>Collected {fmtDate(d.collectedAt)}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ImpactPanel refreshKey={tick} />
    </div>
  );
}
