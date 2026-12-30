import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, clearAuth } from '../services/api.js';
import { ClockIcon, EyeIcon, EyeOffIcon, ShieldCheckIcon } from './Icons.jsx';

function formatRemaining(expiresAt) {
  if (!expiresAt) return '';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'EXPIRED';
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${String(mins).padStart(2, '0')}m remaining`;
}

/**
 * Mandatory blocking popup shown immediately on the Home Page (or Admin Center root)
 * after first-time login with a temporary password.
 * Intentionally provides NO close (X), cancel, skip, or dismiss button.
 */
export default function ForcePasswordModal({ user, onComplete }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(() => formatRemaining(user?.tempPasswordExpires));
  const navigate = useNavigate();

  const isVisible = Boolean(user?.mustChangePassword);

  // Lock background page scroll while mandatory popup is active
  useEffect(() => {
    if (!isVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const blockEscape = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', blockEscape, true);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', blockEscape, true);
    };
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible || !user?.tempPasswordExpires) return;
    const update = () => setRemaining(formatRemaining(user.tempPasswordExpires));
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [isVisible, user?.tempPasswordExpires]);

  if (!isVisible) return null;

  const isExpired = remaining === 'EXPIRED' || Boolean(user?.tempPasswordLocked);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (isExpired) {
      setError(
        'Your temporary password expired after 24 hours. Please contact administration to unlock your account.'
      );
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('New Password and Confirm New Password do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await authApi.changePassword(password);
      onComplete?.(res.user);
    } catch (err) {
      setError(err.message || 'Could not update your password. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="force-pw-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="force-pw-title"
      aria-describedby="force-pw-desc"
    >
      <div className="force-pw-card">
        <div className="force-pw-accent" aria-hidden="true" />

        <div className="force-pw-header">
          <span className={`force-pw-icon ${isExpired ? 'expired' : ''}`}>
            <ShieldCheckIcon size={24} />
          </span>
          <div>
            <h2 id="force-pw-title">
              {isExpired ? 'Temporary Password Expired' : 'Mandatory Password Change'}
            </h2>
            {!isExpired && remaining && (
              <span className="force-pw-timer">
                <ClockIcon size={12} />
                <span>{remaining}</span>
              </span>
            )}
          </div>
        </div>

        <p id="force-pw-desc" className="force-pw-message">
          {isExpired
            ? 'Your 24-hour temporary password has expired. You can no longer log in with it or generate another one. Please contact administration to reset your access.'
            : 'You have successfully logged in using a temporary password. For your account security, you must immediately change your temporary password to your own permanent password before accessing the application.'}
        </p>

        {isExpired ? (
          <button
            type="button"
            className="force-pw-submit"
            onClick={() => {
              clearAuth();
              navigate('/sign-in', { replace: true });
            }}
          >
            Return to Sign In
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="force-pw-form" noValidate>
            <label className="force-pw-field">
              <span>New Password</span>
              <div className="input-with-action">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter a strong permanent password (min. 8 characters)"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoFocus
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide new password' : 'Show new password'}
                >
                  {showPass ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
            </label>

            <label className="force-pw-field">
              <span>Confirm New Password</span>
              <div className="input-with-action">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new permanent password"
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
            </label>

            {error && (
              <div className="force-pw-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="force-pw-submit" disabled={busy}>
              {busy ? 'Updating Password…' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
