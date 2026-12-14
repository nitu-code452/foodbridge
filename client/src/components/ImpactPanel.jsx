import { useEffect, useState } from 'react';
import { api } from '../api';

export default function ImpactPanel({ scope = 'me', refreshKey }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    api(scope === 'public' ? '/impact' : '/impact/me').then(setData).catch(() => setData(null));
  }, [scope, refreshKey]);

  if (!data) return null;
  const maxMeals = Math.max(1, ...data.monthly.map((m) => m.meals));

  return (
    <div className="card impact">
      <h3>{scope === 'public' ? 'Platform impact' : 'Your impact'}</h3>
      <div className="stats">
        <div><b>{data.mealsServed}</b><span>meals served</span></div>
        <div><b>{data.foodRescuedKg} kg</b><span>food rescued</span></div>
        <div><b>{data.co2AvoidedKg} kg</b><span>CO₂ avoided (est.)</span></div>
        <div><b>{data.donationsCollected}</b><span>pickups completed</span></div>
      </div>
      {data.monthly.length > 0 && (
        <div className="bars">
          {data.monthly.map((m) => (
            <div key={m.month} className="bar" title={`${m.meals} meals`}>
              <div style={{ height: `${(m.meals / maxMeals) * 100}%` }} />
              <small>{m.month.slice(2)}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
