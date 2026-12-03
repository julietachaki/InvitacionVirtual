import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, setToken } from '../api/client.js';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await api('/admin/login', {
        method: 'POST',
        body: { password },
      });
      setToken(token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rosa-100 via-crema to-rosa-200 px-4">
      <motion.form
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        onSubmit={handleSubmit}
        className="card w-full max-w-sm"
      >
        <div className="mb-6 text-center">
          <span className="text-3xl">🌸</span>
          <h1 className="mt-2 font-display text-3xl font-semibold text-rosa-800">
            Panel de administración
          </h1>
          <p className="mt-1 text-sm text-tinta/60">
            Clave de acceso al evento
          </p>
        </div>

        <label className="sr-only" htmlFor="password">
          Clave de acceso
        </label>
        <input
          id="password"
          type="password"
          className="input-base"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          required
        />

        {error && (
          <p className="mt-3 text-sm text-rosa-600" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primario mt-4 w-full" disabled={loading}>
          {loading ? 'Validando…' : 'Ingresar'}
        </button>
      </motion.form>
    </div>
  );
}
