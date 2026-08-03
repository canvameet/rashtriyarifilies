const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.data = data;
    throw err;
  }
  return data;
}

export const signup = payload => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) });
export const verifyOtp = payload => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) });
export const resendOtp = payload => request('/auth/resend-otp', { method: 'POST', body: JSON.stringify(payload) });
export const login = payload => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
export const googleLogin = payload => request('/auth/google', { method: 'POST', body: JSON.stringify(payload) });
