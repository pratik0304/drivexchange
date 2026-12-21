import React, { useEffect, useState } from 'react';
import { Bell, Trash2 } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const isBuyer = user?.role === 'BUYER';
  const [profile, setProfile] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    apiRequest('/api/users/me').then(setProfile);
    if (isBuyer) {
      apiRequest('/api/users/alerts').then(setAlerts).catch(() => {});
    }
  }, [isBuyer]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaved('');
    const updated = await apiRequest('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify({
        fullName: profile.fullName,
        phone: profile.phone,
        location: profile.location,
        preferredPaymentGateway: profile.preferredPaymentGateway,
        vehiclePreferences: profile.vehiclePreferences,
      }),
    });
    setProfile(updated);
    updateUserProfile(updated);
    setSaved('Profile preferences updated.');
  };

  const deleteAlert = async (id) => {
    await apiRequest(`/api/users/alerts/${id}`, { method: 'DELETE' });
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  if (!profile) return <div className="p-8 text-sm text-slate-500">Loading profile...</div>;

  return (
    <div className={`mx-auto px-4 py-8 sm:px-6 ${isBuyer ? 'max-w-5xl grid grid-cols-1 gap-8 md:grid-cols-2' : 'max-w-xl'}`}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-extrabold text-slate-900">Profile & Payment Preferences</h1>
        {saved && <p className="mt-2 text-xs font-semibold text-emerald-600">{saved}</p>}

        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Full Name</label>
            <input
              value={profile.fullName || ''}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Phone</label>
            <input
              value={profile.phone || ''}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Location</label>
            <input
              value={profile.location || ''}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Preferred Payment Gateway</label>
            <select
              value={profile.preferredPaymentGateway || 'STRIPE'}
              onChange={(e) => setProfile({ ...profile, preferredPaymentGateway: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="STRIPE">Stripe</option>
              <option value="PAYPAL">PayPal</option>
              <option value="RAZORPAY">Razorpay</option>
            </select>
          </div>
          {isBuyer && (
            <div>
              <label className="text-xs font-semibold text-slate-700">Vehicle Preferences</label>
              <textarea
                rows={3}
                value={profile.vehiclePreferences || ''}
                onChange={(e) => setProfile({ ...profile, vehiclePreferences: e.target.value })}
                placeholder="Preferred body styles, fuel types, budget..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
          <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
            Save Profile
          </button>
        </form>
      </div>

      {isBuyer && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <Bell className="h-5 w-5 text-blue-600" />
            Saved New-Listing Alerts
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Create alerts from the Marketplace search bar to get notified automatically when matching cars are approved.
          </p>

          <div className="mt-5 space-y-3">
            {alerts.length === 0 ? (
              <p className="text-sm text-slate-500">No active search alerts.</p>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">
                      {a.make || 'Any Brand'} {a.model || ''}
                    </p>
                    <p className="text-slate-500">
                      Max Price: {a.maxPrice ? formatINR(a.maxPrice) : 'Any'} · Min Year: {a.minYear || 'Any'}
                    </p>
                  </div>
                  <button onClick={() => deleteAlert(a.id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
