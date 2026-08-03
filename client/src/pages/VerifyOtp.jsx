import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { verifyOtp, resendOtp } from '../api.js';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const inputsRef = useRef([]);

  if (!email) {
    navigate('/signup');
    return null;
  }

  function handleDigitChange(index, value) {
    if (!/^\d?$/.test(value)) return;
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Enter the 6-digit code');
      return;
    }
    setLoading(true);
    try {
      const data = await verifyOtp({ email, code });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setMessage('');
    try {
      await resendOtp({ email });
      setMessage('A new code has been sent to your email');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout>
      <h1>Verify your email</h1>
      <p className="subtitle">Enter the 6-digit code sent to {email}</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="otp-inputs">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={el => (inputsRef.current[i] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={e => handleDigitChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
            />
          ))}
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify'}
        </button>
      </form>
      {error && <p className="auth-message error">{error}</p>}
      {message && <p className="auth-message success">{message}</p>}
      <p className="auth-switch">
        Didn't get a code?{' '}
        <button type="button" className="link" onClick={handleResend}>
          Resend
        </button>
      </p>
    </AuthLayout>
  );
}
