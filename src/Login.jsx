import React, { useState } from 'react';
import { useAuth } from './AuthContext';

const Login = ({ onSwitchToSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    // Simulate login - in real app, this would call an API
    const userData = { email, name: email.split('@')[0] };
    login(userData);
  };

  return (
    <div className="auth-container">
      <style>{`
        .auth-container {
          --bg: #10162B;
          --bg-elevated: #171F3D;
          --paper: #F6F3EA;
          --gold: #D4A24E;
          --gold-bright: #E8BA6E;
          --teal: #3FC1A0;
          --coral: #E8654A;
          --ink: #EDEAE0;
          --ink-dim: #B7BEDB;
          --muted: #8891B0;
          --line: rgba(150, 100, 54, 0.6);
          --line-strong: rgba(245, 226, 61, 0.88);
          --radius: 14px;
          --display: "Big Shoulders Display", sans-serif;
          --body: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;

          min-height: 100vh;
          background: var(--bg);
          color: var(--ink);
          font-family: var(--body);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .auth-card {
          background: var(--bg-elevated);
          border: 1px solid var(--line);
          border-radius: var(--radius);
          padding: 40px;
          width: 100%;
          max-width: 420px;
          box-shadow: 0 20px 50px rgba(88, 228, 216, 0.88);
        }

        .auth-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .auth-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-family: var(--display);
          font-size: 28px;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 8px;
        }

        .auth-logo-mark {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .auth-subtitle {
          color: var(--ink-dim);
          font-size: 14px;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group label {
          font-size: 12px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--muted);
          font-weight: 500;
        }

        .form-group input {
          background: var(--bg);
          border: 1px solid var(--line-strong);
          color: var(--ink);
          border-radius: 8px;
          padding: 12px 14px;
          font-size: 15px;
          outline: none;
          transition: border-color 0.15s ease;
        }

        .form-group input:focus {
          border-color: var(--gold-bright);
        }

        .form-group input::placeholder {
          color: var(--muted);
        }

        .auth-button {
          background: var(--gold);
          color: #1A1406;
          border: none;
          padding: 14px 24px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 15px;
          cursor: pointer;
          transition: transform 0.15s ease, background 0.15s ease;
          margin-top: 8px;
        }

        .auth-button:hover {
          background: var(--gold-bright);
          transform: translateY(-2px);
        }

        .auth-error {
          color: var(--coral);
          font-size: 13px;
          text-align: center;
          padding: 10px;
          background: rgba(232, 101, 74, 0.1);
          border-radius: 8px;
          border: 1px solid rgba(232, 101, 74, 0.3);
        }

        .auth-footer {
          text-align: center;
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid var(--line);
          color: var(--ink-dim);
          font-size: 14px;
        }

        .auth-footer a {
          color: var(--gold-bright);
          text-decoration: none;
          font-weight: 500;
        }

        .auth-footer a:hover {
          text-decoration: underline;
        }
      `}</style>

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <div className="auth-logo-mark">
              <img src="logo.png" alt="logo" style={{ width: '35px', height: '35px' }} />
            </div>
            Pollify
          </div>
          <p className="auth-subtitle">Sign in to your account</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="auth-button">
            Sign In
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account? <button onClick={onSwitchToSignup} style={{ background: 'none', border: 'none', color: 'var(--gold-bright)', textDecoration: 'none', fontWeight: '500', cursor: 'pointer', padding: 0, font: 'inherit' }}>Sign up</button>
        </div>
      </div>
    </div>
  );
};

export default Login;
