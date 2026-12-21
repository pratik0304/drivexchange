import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CarDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [sellerReviews, setSellerReviews] = useState({ reviews: [], averageRating: 0, totalReviews: 0 });
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [gateway, setGateway] = useState('STRIPE');
  const [installmentMonths, setInstallmentMonths] = useState(1);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLoadError('');
    setActivePhotoIdx(0);
    apiRequest(`/api/cars/${id}`)
      .then((data) => {
        setCar(data);
        apiRequest(`/api/reviews/seller/${data.seller.id}`).then(setSellerReviews).catch(() => {});
      })
      .catch((err) => setLoadError(err.message));
    if (user) {
      apiRequest(`/api/messages/car/${id}`).then(setMessages).catch(() => {});
    }
  }, [id, user]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    setErrorMsg('');
    try {
      const sent = await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ carId: Number(id), content: msgText }),
      });
      setMessages((prev) => [...prev, sent]);
      setMsgText('');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const tx = await apiRequest('/api/transactions/checkout', {
        method: 'POST',
        body: JSON.stringify({
          carId: car.id,
          gateway,
          installmentMonths: Number(installmentMonths),
          simulateFailure,
        }),
      });
      if (tx.status === 'FAILED') {
        setErrorMsg(`Payment failed: ${tx.failureReason}`);
      } else {
        setStatusMsg('Payment successful! Invoice generated and ready for download.');
        setCheckoutOpen(false);
        setTimeout(() => navigate('/transactions'), 1200);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl p-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {loadError}
        </div>
      </div>
    );
  }

  if (!car) {
    return <div className="mx-auto max-w-5xl p-8 text-sm text-slate-500">Loading vehicle details...</div>;
  }

  const isOwner = user && user.userId === car.seller.id;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      {statusMsg && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <img
              src={car.photoUrls?.[activePhotoIdx] || car.photoUrls?.[0] || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80'}
              alt={`${car.make} ${car.model}`}
              className="h-80 w-full object-cover sm:h-96"
            />
            {car.photoUrls?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {car.photoUrls.map((url, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`overflow-hidden rounded-lg border-2 transition ${
                      activePhotoIdx === idx ? 'border-blue-600' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="h-16 w-24 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900">Vehicle Specifications</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Make</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.make}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Model</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.model}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Year</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.manufactureYear}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Mileage</p>
                <p className="mt-0.5 font-bold text-slate-900">{Number(car.mileage).toLocaleString()} mi</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Fuel</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.fuelType || 'N/A'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Transmission</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.transmission || 'N/A'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Color</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.color || 'N/A'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Location</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.location || 'N/A'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Status</p>
                <p className="mt-0.5 font-bold text-slate-900">{car.status}</p>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-bold text-slate-900">Description</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{car.description}</p>

            {car.features?.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-bold text-slate-900">Included Features</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {car.features.map((f, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {f}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Seller Ratings & Reviews */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Seller Reviews</h2>
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-600">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                {sellerReviews.averageRating || 'New'} ({sellerReviews.totalReviews} reviews)
              </div>
            </div>
            {sellerReviews.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No buyer reviews yet for this seller.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {sellerReviews.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{rev.buyer.fullName}</span>
                      <span className="font-semibold text-amber-600">{rev.rating}/5 Stars</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700">{rev.comment}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Car Condition: {rev.carConditionRating}/5 · Communication: {rev.communicationRating}/5
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Purchase & Seller Contact */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {car.manufactureYear} {car.make}
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">{car.model}</h1>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-3xl font-extrabold text-blue-600">
                {formatINR(car.price)}
              </p>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                ~{formatINR(Math.round(Number(car.price) / 12))}/mo
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
              Protected by DriveXchange payment gateway & automatic PDF invoicing.
            </div>

            {car.status === 'APPROVED' && !isOwner ? (
              user ? (
                <button
                  onClick={() => setCheckoutOpen(true)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  <CreditCard className="h-4 w-4" />
                  Buy Vehicle / Installments
                </button>
              ) : (
                <Link
                  to="/auth"
                  className="mt-5 block w-full rounded-xl bg-blue-600 py-3 text-center text-sm font-bold text-white hover:bg-blue-700"
                >
                  Sign In to Purchase
                </Link>
              )
            ) : (
              <div className="mt-5 rounded-xl bg-slate-100 py-3 text-center text-xs font-bold text-slate-600">
                {isOwner ? 'This is your listing' : `Listing Status: ${car.status}`}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <p className="font-bold text-slate-900">Seller: {car.seller.fullName}</p>
              <p className="mt-0.5">{car.seller.location || car.location}</p>
            </div>
          </div>

          {/* Direct Seller Messaging */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              Contact Seller
            </h3>
            {!user ? (
              <p className="mt-2 text-xs text-slate-500">Sign in to message the seller directly.</p>
            ) : isOwner ? (
              <p className="mt-2 text-xs text-slate-500">View buyer inquiries in the Messages tab.</p>
            ) : (
              <>
                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-2.5 text-xs ${
                        m.sender.id === user.userId
                          ? 'ml-6 bg-blue-600 text-white'
                          : 'mr-6 bg-slate-100 text-slate-800'
                      }`}
                    >
                      <p className="font-semibold">{m.sender.fullName}</p>
                      <p className="mt-0.5">{m.content}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendMessage} className="mt-3 flex gap-2">
                  <input
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Ask about condition, inspection..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-extrabold text-slate-900">Complete Vehicle Purchase</h2>
            <p className="mt-1 text-xs text-slate-500">
              {car.manufactureYear} {car.make} {car.model} — Total {formatINR(car.price)}
            </p>

            <form onSubmit={handleCheckout} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Payment Gateway</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {['STRIPE', 'PAYPAL', 'RAZORPAY'].map((gw) => (
                    <button
                      type="button"
                      key={gw}
                      onClick={() => setGateway(gw)}
                      className={`rounded-lg border py-2 text-xs font-bold ${
                        gateway === gw
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {gw}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Payment Plan</label>
                <select
                  value={installmentMonths}
                  onChange={(e) => setInstallmentMonths(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value={1}>Full Payment ({formatINR(car.price)} now)</option>
                  <option value={3}>3 Monthly Installments (~{formatINR(Math.round(car.price / 3))}/mo)</option>
                  <option value={6}>6 Monthly Installments (~{formatINR(Math.round(car.price / 6))}/mo)</option>
                  <option value={12}>12 Monthly Installments (~{formatINR(Math.round(car.price / 12))}/mo)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                />
                Simulate payment gateway failure (tests real-time failure notification)
              </label>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                >
                  Pay Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
