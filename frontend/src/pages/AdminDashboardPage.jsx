import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, PlusCircle, Shield, Trash2, X } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('listings');
  const [overview, setOverview] = useState(null);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('Incomplete vehicle details or policy check failed.');
  const [error, setError] = useState('');

  const loadData = () => {
    apiRequest('/api/admin/overview').then(setOverview).catch((e) => setError(e.message));
    apiRequest('/api/admin/listings').then(setListings).catch((e) => setError(e.message));
    apiRequest('/api/admin/users').then(setUsers).catch((e) => setError(e.message));
    apiRequest('/api/admin/transactions').then(setTransactions).catch((e) => setError(e.message));
    apiRequest('/api/admin/reviews').then(setReviews).catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadData();
  }, []);

  const approveListing = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/admin/listings/${id}/approve`, { method: 'PATCH' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteListing = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/cars/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const rejectListing = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setError('');
    try {
      await apiRequest(`/api/admin/listings/${rejectTarget.id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: rejectReason.trim() || 'Did not meet marketplace policy guidelines.' }),
      });
      setRejectTarget(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleUser = async (id) => {
    await apiRequest(`/api/admin/users/${id}/toggle-active`, { method: 'PATCH' });
    loadData();
  };

  const moderateReview = async (id, status) => {
    await apiRequest(`/api/admin/reviews/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
        </div>
        <Link
          to="/sell"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add Car Listing
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Users</p>
            <p className="mt-1 text-2xl font-extrabold">{overview.totalUsers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Total Listings</p>
            <p className="mt-1 text-2xl font-extrabold">{overview.totalListings}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold text-amber-700">Pending Approval</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">{overview.pendingListings}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Transactions</p>
            <p className="mt-1 text-2xl font-extrabold">{overview.totalTransactions}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-700">Volume Collected</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800">
              {formatINR(overview.totalRevenueCollected || 0)}
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {['listings', 'users', 'transactions', 'reviews'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide ${
              tab === t ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'listings' && (
        <div className="space-y-3">
          {listings.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-900">
                  {c.manufactureYear} {c.make} {c.model} — {formatINR(c.price)}
                </p>
                <p className="text-xs text-slate-500">
                  Seller: {c.seller.fullName} · Status: <strong>{c.status}</strong>
                </p>
              </div>
              <div className="flex gap-2">
                {c.status !== 'APPROVED' && c.status !== 'SOLD' && (
                  <button
                    onClick={() => approveListing(c.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {c.status === 'PENDING_APPROVAL' && (
                  <button
                    onClick={() => {
                      setRejectTarget(c);
                      setRejectReason('Incomplete vehicle details or policy check failed.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                {c.status !== 'SOLD' && (
                  <button
                    onClick={() => deleteListing(c.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900">
                    #{u.id} · {u.fullName}
                  </p>
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    {u.role}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      u.active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.active ? 'Active' : 'Suspended'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
                  <span>Email: <strong>{u.email}</strong></span>
                  <span>Phone: <strong>{u.phone || 'N/A'}</strong></span>
                  <span>Location: <strong>{u.location || 'N/A'}</strong></span>
                  <span>Preferred Gateway: <strong>{u.preferredPaymentGateway || 'RAZORPAY'}</strong></span>
                  <span>Joined: <strong>{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : 'N/A'}</strong></span>
                  {u.vehiclePreferences && (
                    <span className="sm:col-span-2 lg:col-span-3">
                      Vehicle Preferences: <strong>{u.vehiclePreferences}</strong>
                    </span>
                  )}
                </div>
              </div>
              {u.role !== 'ADMIN' && (
                <button
                  onClick={() => toggleUser(u.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white ${
                    u.active ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {u.active ? 'Suspend' : 'Activate'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'transactions' && (
        <div className="space-y-3">
          {transactions.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-900">
                  {t.transactionRef} · {t.carListing.make} {t.carListing.model}
                </p>
                <p className="text-xs text-slate-500">
                  {t.buyer.fullName} paid {t.seller.fullName} via {t.gateway}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold text-slate-900">
                  {formatINR(t.paidAmount)} / {formatINR(t.totalAmount)}
                </p>
                <p className="text-slate-500">{t.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews submitted yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-bold text-slate-900">
                    {r.buyer.fullName} rated {r.seller.fullName} ({r.rating}/5)
                  </p>
                  <p className="text-xs text-slate-600">{r.comment}</p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-400">Status: {r.status}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => moderateReview(r.id, 'APPROVED')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => moderateReview(r.id, 'REJECTED')}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Hide
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Reject Listing</h3>
            <p className="mt-1 text-xs text-slate-500">
              {rejectTarget.manufactureYear} {rejectTarget.make} {rejectTarget.model}
            </p>
            <form onSubmit={rejectListing} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Rejection Reason</label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
