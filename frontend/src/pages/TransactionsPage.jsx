import React, { useEffect, useState } from 'react';
import { Download, FileText, Star } from 'lucide-react';
import { apiRequest, downloadInvoicePdf, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reviewTx, setReviewTx] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    carConditionRating: 5,
    communicationRating: 5,
    comment: '',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadAll = () => {
    apiRequest('/api/transactions/mine').then(setTransactions).catch(() => {});
    apiRequest('/api/invoices/mine').then(setInvoices).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const payNextInstallment = async (tx) => {
    setError('');
    setMsg('');
    try {
      await apiRequest(`/api/transactions/${tx.id}/installments`, {
        method: 'POST',
        body: JSON.stringify({ gateway: tx.gateway, simulateFailure: false }),
      });
      setMsg(`Installment paid for ${tx.transactionRef}! Invoice updated.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          transactionId: reviewTx.id,
          rating: Number(reviewForm.rating),
          carConditionRating: Number(reviewForm.carConditionRating),
          communicationRating: Number(reviewForm.communicationRating),
          comment: reviewForm.comment,
        }),
      });
      setMsg('Review submitted! Thank you for your feedback.');
      setReviewTx(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {user?.role === 'SELLER' ? 'Sales & Invoices' : 'Purchases, Installments & Invoices'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {user?.role === 'SELLER'
            ? 'Track buyer payments, installment progress, and download sale PDF invoices.'
            : 'Track payments, complete remaining installments, download PDF invoices, and rate sellers.'}
        </p>
      </div>

      {msg && <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{msg}</div>}
      {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}

      <div className="space-y-4">
        {transactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No transactions yet.
          </div>
        ) : (
          transactions.map((tx) => {
            const isBuyer = tx.buyer.id === user.userId;
            return (
              <div key={tx.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-400">{tx.transactionRef} · {tx.gateway}</span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {tx.carListing.manufactureYear} {tx.carListing.make} {tx.carListing.model}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Buyer: {tx.buyer.fullName} · Seller: {tx.seller.fullName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        tx.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : tx.status === 'PARTIAL'
                          ? 'bg-blue-100 text-blue-700'
                          : tx.status === 'FAILED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {tx.status}
                    </span>
                    <p className="mt-1 text-sm font-extrabold text-slate-900">
                      Paid {formatINR(tx.paidAmount)} / {formatINR(tx.totalAmount)}
                    </p>
                  </div>
                </div>

                {tx.installmentPlanMonths > 1 && tx.status !== 'FAILED' && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Installment Plan: {tx.installmentsPaid} of {tx.installmentPlanMonths} paid</span>
                      {isBuyer && tx.status === 'PARTIAL' && (
                        <button
                          onClick={() => payNextInstallment(tx)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          Pay Next Installment
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {isBuyer && tx.status !== 'FAILED' && (
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => setReviewTx(tx)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <Star className="h-3.5 w-3.5" />
                      Rate Seller
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Invoices Section */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Downloadable PDF Invoices</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {invoices.length === 0 ? (
            <p className="text-sm text-slate-500">No invoices generated yet.</p>
          ) : (
            invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{inv.invoiceNumber}</p>
                    <p className="text-xs text-slate-600">{inv.carTitle}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatINR(inv.paidAmount)} / {formatINR(inv.totalAmount)} · {inv.status}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => downloadInvoicePdf(inv.id, `${inv.invoiceNumber}.pdf`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Review Modal */}
      {reviewTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Rate {reviewTx.seller.fullName}</h3>
            <p className="text-xs text-slate-500">{reviewTx.carListing.make} {reviewTx.carListing.model}</p>

            <form onSubmit={submitReview} className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold">Overall (1-5)</label>
                  <input type="number" min={1} max={5} value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold">Condition</label>
                  <input type="number" min={1} max={5} value={reviewForm.carConditionRating}
                    onChange={(e) => setReviewForm({ ...reviewForm, carConditionRating: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold">Comms</label>
                  <input type="number" min={1} max={5} value={reviewForm.communicationRating}
                    onChange={(e) => setReviewForm({ ...reviewForm, communicationRating: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Review Comment</label>
                <textarea rows={3} required value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Share your buying experience..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setReviewTx(null)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit"
                  className="flex-1 rounded-lg bg-blue-600 py-2 text-xs font-bold text-white">Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
