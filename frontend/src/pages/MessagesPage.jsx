import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function MessagesPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState({});

  const loadMessages = () => {
    apiRequest('/api/messages').then(setMessages).catch(() => {});
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const sendReply = async (carId, recipientId) => {
    const text = replyText[`${carId}-${recipientId}`];
    if (!text?.trim()) return;
    await apiRequest('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ carId, recipientId, content: text }),
    });
    setReplyText((prev) => ({ ...prev, [`${carId}-${recipientId}`]: '' }));
    loadMessages();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Buyer & Seller Messages</h1>
      <p className="mt-1 text-sm text-slate-500">Direct inquiries and negotiations across your listings.</p>

      <div className="mt-6 space-y-4">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No messages yet.
          </div>
        ) : (
          messages.map((m) => {
            const otherParty = m.sender.id === user.userId ? m.recipient : m.sender;
            const key = `${m.carListing.id}-${otherParty.id}`;
            return (
              <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-sm font-bold text-slate-900">
                    {m.carListing.manufactureYear} {m.carListing.make} {m.carListing.model}
                  </span>
                  <span className="text-xs text-slate-500">
                    {m.sender.fullName} → {m.recipient.fullName}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-700">{m.content}</p>

                <div className="mt-4 flex gap-2">
                  <input
                    value={replyText[key] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [key]: e.target.value })}
                    placeholder={`Reply to ${otherParty.fullName}...`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    onClick={() => sendReply(m.carListing.id, otherParty.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Reply
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
