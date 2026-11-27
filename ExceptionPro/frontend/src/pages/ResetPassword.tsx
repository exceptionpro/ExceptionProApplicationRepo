import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!token) {
      setError('Invalid or missing password reset token. Please request a new reset link.');
      return;
    }

    if (!newPassword || !confirmPassword) {
      setError('Please enter and confirm your new password.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/api/users/reset-password', {
        token,
        newPassword,
        confirmPassword
      });
      setSuccess(
        response.data?.message ||
          'Your password has been reset successfully. Redirecting to Sign In...'
      );
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to reset password. The reset link may have expired.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="login-left-section">
        <h1 className="login-slogan">
          Find Buyers. Meet Suppliers. Connect. Collaborate and Grow Business.
        </h1>
        <div className="login-image-container">
          <img
            src="/b2b-showcase.png"
            alt="B2B Collaboration Showcase"
            className="login-showcase-image"
          />
        </div>
      </div>

      <div className="login-right-section">
        <div className="glass-card glass-card-sm">
          <h2 className="card-title">Reset Password</h2>
          <p className="card-subtitle">
            Enter a new password for your ExceptionPro account
          </p>

          {!token && !success && (
            <div className="alert-error">
              Missing password reset token. Please request a new password reset link from the Sign In page.
            </div>
          )}

          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter new password (min 6 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={submitting || Boolean(success)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting || Boolean(success)}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                type="submit"
                className="btn-primary"
                style={{ flex: 1, marginTop: 0 }}
                disabled={submitting || !token || Boolean(success)}
              >
                {submitting ? 'Resetting...' : 'Reset Password'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate('/login')}
                style={{ flex: 1, marginTop: 0 }}
              >
                Back to Sign In
              </button>
            </div>
          </form>

          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
              marginTop: '1.5rem',
              textAlign: 'center'
            }}
          >
            Remembered your password?{' '}
            <Link
              to="/login"
              className="helper-link"
              style={{ display: 'inline', marginTop: 0 }}
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
