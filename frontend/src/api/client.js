const BASE_URL = '';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const num = Number(value || 0);
  return inrFormatter.format(Number.isFinite(num) ? num : 0);
}

export function getToken() {
  return localStorage.getItem('dx_token');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMessage = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) errMessage = data.error;
      else if (data?.message) errMessage = data.message;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(errMessage);
  }

  if (res.status === 204) return null;
  return res.json();
}

export async function downloadInvoicePdf(invoiceId, filename = 'invoice.pdf') {
  const token = getToken();
  const res = await fetch(`${BASE_URL}/api/invoices/${invoiceId}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Could not download invoice PDF');
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
