import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Car,
  CreditCard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, notifications, unreadCount, markNotificationRead, markAllRead } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold transition ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const mobileNavClass = ({ isActive }) =>
    `flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
      isActive ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
    }`;

  const homePath = user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/sell' : '/';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <Link
            to={homePath}
            className="flex shrink-0 items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20">
              <Car className="h-5 w-5" />
            </span>
            <span className="font-display">
              Drive<span className="text-blue-600">Xchange</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {user?.role === 'ADMIN' && (
              <>
                <NavLink to="/admin" className={navClass}>
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  Admin Dashboard
                </NavLink>
                <NavLink to="/sell" className={navClass}>
                  <PlusCircle className="h-4 w-4" />
                  Add Car Listing
                </NavLink>
              </>
            )}

            {user?.role === 'SELLER' && (
              <>
                <NavLink to="/sell" className={navClass}>
                  <PlusCircle className="h-4 w-4" />
                  My Listings
                </NavLink>
                <NavLink to="/messages" className={navClass}>
                  <MessageSquare className="h-4 w-4" />
                  Buyer Messages
                </NavLink>
                <NavLink to="/transactions" className={navClass}>
                  <CreditCard className="h-4 w-4" />
                  Sales & Invoices
                </NavLink>
                <NavLink to="/profile" className={navClass}>
                  Profile
                </NavLink>
              </>
            )}

            {user?.role === 'BUYER' && (
              <>
                <NavLink to="/" className={navClass} end>
                  Marketplace
                </NavLink>
                <NavLink to="/messages" className={navClass}>
                  <MessageSquare className="h-4 w-4" />
                  Messages
                </NavLink>
                <NavLink to="/transactions" className={navClass}>
                  <CreditCard className="h-4 w-4" />
                  Purchases & Invoices
                </NavLink>
                <NavLink to="/profile" className={navClass}>
                  Profile & Alerts
                </NavLink>
              </>
            )}

            {!user && (
              <NavLink to="/" className={navClass} end>
                Marketplace
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                  title="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <span className="text-sm font-bold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => !n.readFlag && markNotificationRead(n.id)}
                            className={`cursor-pointer p-3.5 transition hover:bg-slate-50 ${
                              !n.readFlag ? 'bg-blue-50/50' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">{n.title}</span>
                              {!n.readFlag && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user.role === 'ADMIN' ? (
                <div className="hidden items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    {user.fullName?.charAt(0)?.toUpperCase() || <UserIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="max-w-[130px] truncate text-xs font-semibold text-slate-800">{user.fullName}</span>
                  <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                    {user.role}
                  </span>
                </div>
              ) : (
                <Link
                  to="/profile"
                  className="hidden items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 transition hover:bg-slate-100 sm:flex"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    {user.fullName?.charAt(0)?.toUpperCase() || <UserIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="max-w-[130px] truncate text-xs font-semibold text-slate-800">{user.fullName}</span>
                  <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                    {user.role}
                  </span>
                </Link>
              )}

              <button
                onClick={() => {
                  logout();
                  navigate('/auth');
                }}
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="hidden rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 sm:inline-flex"
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav className="space-y-1">
            {user?.role === 'ADMIN' && (
              <>
                <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Admin Dashboard
                </NavLink>
                <NavLink to="/sell" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Add Car Listing
                </NavLink>
              </>
            )}
            {user?.role === 'SELLER' && (
              <>
                <NavLink to="/sell" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  My Listings
                </NavLink>
                <NavLink to="/messages" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Buyer Messages
                </NavLink>
                <NavLink to="/transactions" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Sales & Invoices
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Profile
                </NavLink>
              </>
            )}
            {user?.role === 'BUYER' && (
              <>
                <NavLink to="/" onClick={() => setMobileOpen(false)} className={mobileNavClass} end>
                  Marketplace
                </NavLink>
                <NavLink to="/messages" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Messages
                </NavLink>
                <NavLink to="/transactions" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Purchases & Invoices
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={mobileNavClass}>
                  Profile & Alerts
                </NavLink>
              </>
            )}
            {!user && (
              <NavLink to="/" onClick={() => setMobileOpen(false)} className={mobileNavClass} end>
                Marketplace
              </NavLink>
            )}
            {user && (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                  navigate('/auth');
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
