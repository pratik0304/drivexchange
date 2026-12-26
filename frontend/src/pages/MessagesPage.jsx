import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function MessagesPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMessages = () => {
    setLoading(true);
    apiRequest('/api/messages')
      .then((data) => {
        setMessages(data);
        setErrorMsg('');
      })
      .catch((err) => setErrorMsg(err.message || 'Could not load messages.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const sendReply = async (e, msgId, carId, recipientId) => {
    e.preventDefault();
    const text = (replyText[msgId] || '').trim();
    if (!text) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ carId, recipientId, content: text }),
      });
      setReplyText((prev) => ({ ...prev, [msgId]: '' }));
      setStatusMsg('Reply sent!');
      setTimeout(() => setStatusMsg(''), 3000);
      loadMessages();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send reply.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2.5">
        <MessageSquare className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-extrabold text-slate-900">
          {user?.role === 'SELLER' ? 'Buyer Messages' : 'Messages'}
        </h1>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Direct inquiries and replies across your vehicle listings.
      </p>

      {statusMsg && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">No messages yet.</p>
            {user?.role === 'BUYER' ? (
              <>
                <p className="mt-1 text-xs text-slate-500">
                  Open any car listing and use the Contact Seller box to start a chat.
                </p>
                <Link
                  to="/"
                  className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Browse Cars
                </Link>
              </>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                When a buyer sends an inquiry about one of your listings, it will appear here.
              </p>
            )}
          </div>
        ) : (
          messages.map((m) => {
            const isSentByMe = m.sender.id === user?.userId;
            const otherParty = isSentByMe ? m.recipient : m.sender;
            return (
              <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <Link
                    to={`/cars/${m.carListing.id}`}
                    className="text-sm font-bold text-blue-700 hover:underline"
                  >
                    {m.carListing.manufactureYear} {m.carListing.make} {m.carListing.model}
                  </Link>
                  <span className="text-xs text-slate-500">
                    {m.sender.fullName} → {m.recipient.fullName}
                    {m.createdAt && ` · ${new Date(m.createdAt).toLocaleString('en-IN')}`}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-800">{m.content}</p>

                <form
                  onSubmit={(e) => sendReply(e, m.id, m.carListing.id, otherParty.id)}
                  className="mt-4 flex gap-2"
                >
                  <input
                    value={replyText[m.id] || ''}
                    onChange={(e) => setReplyText((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    placeholder={`Reply to ${otherParty.fullName}...`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Reply
                  </button>
                </form>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
