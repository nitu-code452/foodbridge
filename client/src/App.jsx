import { useEffect, useState } from 'react';
import { api } from './api';
import AuthForm from './components/AuthForm.jsx';
import DonorDashboard from './components/DonorDashboard.jsx';
import NgoDashboard from './components/NgoDashboard.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import ImpactPanel from './components/ImpactPanel.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('fb_token')) return setLoading(false);
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('fb_token'))
      .finally(() => setLoading(false));
  }, []);

  const onAuth = ({ token, user }) => {
    localStorage.setItem('fb_token', token);
    setUser(user);
  };
  const logout = () => {
    localStorage.removeItem('fb_token');
    setUser(null);
  };

  if (loading) return <p className="center">Loading…</p>;

  return (
    <div className="app">
      <header>
        <h1>🍱 FoodBridge</h1>
        {user && (
          <div className="who">
            <span>
              {user.name} · <b>{user.role.toUpperCase()}</b>
            </span>
            <button className="ghost" onClick={logout}>Log out</button>
          </div>
        )}
      </header>

      {!user ? (
        <div className="landing">
          <section>
            <h2>Rescue surplus food. Feed people. Cut waste.</h2>
            <p>Restaurants and hostels list leftover food; nearby NGOs claim and collect it with OTP-verified pickups.</p>
            <ImpactPanel scope="public" />
          </section>
          <AuthForm onAuth={onAuth} />
        </div>
      ) : user.role === 'donor' ? (
        <DonorDashboard user={user} />
      ) : user.role === 'ngo' ? (
        <NgoDashboard user={user} />
      ) : (
        <AdminDashboard />
      )}
    </div>
  );
}
