import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api';
import ImpactPanel from './ImpactPanel.jsx';

const empty = { title: '', description: '', foodType: 'veg', meals: '', weightKg: '', expiresAt: '', pickupAddress: '', lat: '', lng: '' };

export default function DonorDashboard({ user }) {
  const [form, setForm] = useState({ ...empty, lat: user.location?.lat ?? '', lng: user.location?.lng ?? '' });
  const [list, setList] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [matches, setMatches] = useState(null);
  const [msg, setMsg] = useState('');
  const [tick, setTick] = useState(0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = () => {
    api('/donations/mine').then(setList);
    api('/donations/alerts').then(setAlerts);
    setTick((t) => t + 1);
  };

  useEffect(() => {
    load();
    const id = setInterval(() => api('/donations/alerts').then(setAlerts), 60000); // poll expiry alerts
    return () => clearInterval(id);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api('/donations', {
        method: 'POST',
        body: {
          ...form,
          meals: Number(form.meals),
          weightKg: Number(form.weightKg),
          expiresAt: new Date(form.expiresAt).toISOString(),
          location: { lat: Number(form.lat), lng: Number(form.lng) },
        },
      });
      setForm({ ...empty, lat: form.lat, lng: form.lng });
      setMsg('Listed! Nearby NGOs can now see it.');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const cancel = async (id) => {
    await api(`/donations/${id}`, { method: 'DELETE' });
    load();
  };

  const findNgos = async (id) => setMatches(await api(`/ngos/match/${id}?radiusKm=15`));

  return (
    <div className="grid">
      {alerts.length > 0 && (
        <div className="alerts">
          {alerts.map((a) => (
            <p key={a.id}>⏰ {a.message}</p>
          ))}
        </div>
      )}

      <form className="card" onSubmit={submit}>
        <h3>List surplus food</h3>
        <input placeholder="Title (e.g. 40 plates veg biryani)" value={form.title} onChange={set('title')} required />
        <textarea placeholder="Details (packaging, allergens…)" value={form.description} onChange={set('description')} />
        <div className="row">
          <select value={form.foodType} onChange={set('foodType')}>
            {['veg', 'non-veg', 'bakery', 'raw', 'packaged', 'other'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input type="number" min="1" placeholder="Meals" value={form.meals} onChange={set('meals')} required />
          <input type="number" min="0" step="0.1" placeholder="Weight (kg)" value={form.weightKg} onChange={set('weightKg')} required />
        </div>
        <label className="muted">Best before</label>
        <input type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} required />
        <input placeholder="Pickup address" value={form.pickupAddress} onChange={set('pickupAddress')} required />
        <div className="row">
          <input placeholder="Pickup latitude" value={form.lat} onChange={set('lat')} required />
          <input placeholder="Pickup longitude" value={form.lng} onChange={set('lng')} required />
        </div>
        <button type="submit">Post donation</button>
        {msg && <p className="muted">{msg}</p>}
      </form>

      <ImpactPanel refreshKey={tick} />

      <div className="card wide">
        <h3>My donations</h3>
        <table>
          <thead>
            <tr><th>Food</th><th>Meals</th><th>Expires</th><th>Status</th><th>Pickup OTP</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((d) => (
              <tr key={d._id}>
                <td>{d.title}</td>
                <td>{d.meals}</td>
                <td>{fmtDate(d.expiresAt)}</td>
                <td>
                  <span className={`pill ${d.status}`}>{d.status}</span>
                  {d.claimedBy && <small> by {d.claimedBy.organisation || d.claimedBy.name}</small>}
                </td>
                <td>{d.status === 'claimed' ? <b className="otp">{d.pickupOtp}</b> : '—'}</td>
                <td>
                  {d.status === 'available' && (
                    <>
                      <button className="ghost" onClick={() => findNgos(d._id)}>Nearby NGOs</button>
                      <button className="ghost danger" onClick={() => cancel(d._id)}>Cancel</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {matches && (
          <div className="matches">
            <h4>NGOs within {matches.radiusKm} km</h4>
            {matches.matches.length === 0 ? (
              <p className="muted">No NGOs registered nearby yet.</p>
            ) : (
              <ul>
                {matches.matches.map((n) => (
                  <li key={n._id}>
                    {n.organisation || n.name} — {n.distanceKm} km {n.phone && `· ${n.phone}`}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
