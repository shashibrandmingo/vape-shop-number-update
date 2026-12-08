import { useState } from 'react';
import { Lock, Phone } from 'lucide-react';
import { api, setToken } from '../api';

export default function LoginScreen({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await api.login(password);
      setToken(token);
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand" style={{ marginBottom: 18 }}>
          <div className="brand-icon">
            <Phone size={20} />
          </div>
          <div>
            <h1>Site Number Manager</h1>
            <p>Central Control Panel</p>
          </div>
        </div>

        <h2>Admin Login</h2>
        <p>Apne saari websites ke numbers manage karne ke liye password daalein.</p>

        {error && <div className="error-banner">{error}</div>}

        <div className="field" style={{ marginBottom: 16 }}>
          <label htmlFor="admin-pass">Password</label>
          <input
            id="admin-pass"
            type="password"
            placeholder="Enter admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%' }}
          disabled={loading}
        >
          <Lock size={16} />
          {loading ? 'Logging in...' : 'Login to Dashboard'}
        </button>
      </form>
    </div>
  );
}
