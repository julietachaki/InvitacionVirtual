import { useState } from 'react';

const CAMPOS_DEFECTO = [
  { key: 'quinceanera_nombre', label: 'Nombre de la quinceañera', type: 'text', requerido: true },
  { key: 'fecha_evento', label: 'Fecha y hora del evento', type: 'datetime-local', requerido: true },
  { key: 'salon', label: 'Salón', type: 'text' },
  { key: 'direccion', label: 'Dirección', type: 'text' },
  { key: 'mapa_url', label: 'Link de Google Maps', type: 'url' },
  { key: 'dress_code', label: 'Dress code', type: 'text' },
  { key: 'regalo_texto', label: 'Datos de regalo / alias', type: 'textarea' },
];

function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventConfigForm({ config, onGuardar, campos = CAMPOS_DEFECTO }) {
  const [form, setForm] = useState(() => {
    const base = { ...config };
    if (campos.some((c) => c.key === 'fecha_evento')) {
      base.fecha_evento = toLocalInput(config.fecha_evento);
    }
    return base;
  });
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setOk(false);
    setLoading(true);
    try {
      const datos = { ...form };
      if (campos.some((c) => c.key === 'fecha_evento') && datos.fecha_evento) {
        datos.fecha_evento = new Date(datos.fecha_evento).toISOString();
      }
      await onGuardar(datos);
      setOk(true);
      setTimeout(() => setOk(false), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {campos.map(({ key, label, type, requerido }) => (
          <div key={key} className={type === 'textarea' ? 'sm:col-span-2' : ''}>
            <label className="mb-1 block text-xs font-medium text-tinta/60">
              {label}
            </label>
            {type === 'textarea' ? (
              <textarea
                className="input-base min-h-[90px]"
                value={form[key] || ''}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            ) : (
              <input
                type={type}
                className="input-base"
                value={form[key] || ''}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                required={Boolean(requerido)}
              />
            )}
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-rosa-600">{error}</p>}
      {ok && <p className="text-sm text-green-700">✓ Guardado</p>}

      <button type="submit" className="btn-dorado" disabled={loading}>
        {loading ? 'Guardando…' : 'Guardar datos del evento'}
      </button>
    </form>
  );
}
