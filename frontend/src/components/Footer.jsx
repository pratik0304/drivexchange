import React from 'react';
import { Link } from 'react-router-dom';
import { Car, CheckCircle2, FileText, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  const homePath = user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/sell' : '/';

  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to={homePath} className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                <Car className="h-5 w-5" />
              </span>
              <span className="font-display">
                Drive<span className="text-blue-400">Xchange</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              A transparent automotive marketplace for buying and selling verified vehicles with flexible installment plans, real-time notifications, and instant PDF invoicing.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Stripe · PayPal · Razorpay
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
                <FileText className="h-3.5 w-3.5 text-blue-400" />
                Instant PDF Invoices
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {user?.role === 'ADMIN' ? 'Admin Portal' : user?.role === 'SELLER' ? 'Seller Portal' : 'Marketplace'}
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              {user?.role === 'ADMIN' ? (
                <>
                  <li><Link to="/admin" className="transition hover:text-white">Admin Dashboard</Link></li>
                  <li><Link to="/sell" className="transition hover:text-white">Add Car Listing</Link></li>
                </>
              ) : user?.role === 'SELLER' ? (
                <>
                  <li><Link to="/sell" className="transition hover:text-white">My Listings</Link></li>
                  <li><Link to="/messages" className="transition hover:text-white">Buyer Messages</Link></li>
                  <li><Link to="/transactions" className="transition hover:text-white">Sales & Invoices</Link></li>
                  <li><Link to="/profile" className="transition hover:text-white">Profile</Link></li>
                </>
              ) : user?.role === 'BUYER' ? (
                <>
                  <li><Link to="/" className="transition hover:text-white">Browse Vehicles</Link></li>
                  <li><Link to="/messages" className="transition hover:text-white">Messages</Link></li>
                  <li><Link to="/transactions" className="transition hover:text-white">Purchases & Invoices</Link></li>
                  <li><Link to="/profile" className="transition hover:text-white">Saved Search Alerts</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/" className="transition hover:text-white">Browse Vehicles</Link></li>
                  <li><Link to="/auth" className="transition hover:text-white">Sign In</Link></li>
                  <li><Link to="/auth?mode=register" className="transition hover:text-white">Create Account</Link></li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Trust & Safety</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Admin-reviewed listings
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-blue-400" />
                Verified buyer-seller ratings
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-blue-400" />
                Real-time WebSocket updates
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} DriveXchange. All rights reserved.</p>
          <p>Spring Boot · React · Tailwind CSS · MySQL/PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
