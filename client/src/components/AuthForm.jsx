import { useState } from 'react';
import { api } from '../api';

export default function AuthForm({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'donor', organisation: '', city: '', lat: '', lng: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const useMyLocation = () =>
    navigator.geolocation?.getCurrentPosition((p) =>
      setForm((f) => ({ ...f, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) }))
    );

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : {
              ...form,
              location: form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : undefined,
            };
      onAuth(await api(`/auth/${mode}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <h3>{mode === 'login' ? 'Log in' : 'Create an account'}</h3>
      {mode === 'register' && (
        <>
          <input placeholder="Your name" value={form.name} onChange={set('name')} required />
          <select value={form.role} onChange={set('role')}>
            <option value="donor">Donor (restaurant / hostel / caterer)</option>
            <option value="ngo">NGO / volunteer group</option>
          </select>
          <input placeholder="Organisation name" value={form.organisation} onChange={set('organisation')} />
          <input placeholder="City" value={form.city} onChange={set('city')} />
          <div className="row">
            <input placeholder="Latitude" value={form.lat} onChange={set('lat')} />
            <input placeholder="Longitude" value={form.lng} onChange={set('lng')} />
            <button type="button" className="ghost" onClick={useMyLocation}>📍</button>
          </div>
        </>
      )}
      <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
      <input type="password" placeholder="Password" value={form.password} onChange={set('password')} required />
      {error && <p className="error">{error}</p>}
      <button type="submit">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <p className="muted">
        {mode === 'login' ? 'New here? ' : 'Already registered? '}
        <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === 'login' ? 'register' : 'login'); }}>
          {mode === 'login' ? 'Create an account' : 'Log in'}
        </a>
      </p>
    </form>
  );
}
