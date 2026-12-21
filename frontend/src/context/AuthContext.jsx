import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('dx_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!localStorage.getItem('dx_token')) return;
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore if session expired
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    loadNotifications();

    const stompClient = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        stompClient.subscribe(`/topic/notifications/${user.userId}`, (message) => {
          const notif = JSON.parse(message.body);
          setNotifications((prev) => [notif, ...prev]);
          setUnreadCount((c) => c + 1);
          setToast(notif);
          setTimeout(() => setToast(null), 5000);
        });
      },
    });
    stompClient.activate();

    return () => {
      stompClient.deactivate();
    };
  }, [user, loadNotifications]);

  const loginSuccess = (authRes) => {
    localStorage.setItem('dx_token', authRes.token);
    const userObj = {
      userId: authRes.userId,
      fullName: authRes.fullName,
      email: authRes.email,
      role: authRes.role,
    };
    localStorage.setItem('dx_user', JSON.stringify(userObj));
    setUser(userObj);
  };

  const logout = () => {
    localStorage.removeItem('dx_token');
    localStorage.removeItem('dx_user');
    setUser(null);
  };

  const updateUserProfile = (updated) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, fullName: updated.fullName || prev.fullName };
      localStorage.setItem('dx_user', JSON.stringify(next));
      return next;
    });
  };

  const markNotificationRead = async (id) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readFlag: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, readFlag: true })));
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loginSuccess,
        logout,
        updateUserProfile,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllRead,
        refreshNotifications: loadNotifications,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-blue-200 bg-white p-4 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{toast.type?.replaceAll('_', ' ')}</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{toast.title}</p>
              <p className="mt-1 text-xs text-slate-600">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-xs text-slate-400 hover:text-slate-700">
              Dismiss
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
