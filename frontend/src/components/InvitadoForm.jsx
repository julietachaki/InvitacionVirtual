import { useState } from 'react';

const VALOR_INICIAL = { nombre_grupo: '', telefono: '', cupo_maximo: 1 };

export default function InvitadoForm({ onCrear, existente, onGuardar, onCancelar }) {
  const [form, setForm] = useState(
    existente
      ? {
          nombre_grupo: existente.nombre_grupo,
          telefono: existente.telefono || '',
          cupo_maximo: existente.cupo_maximo,
        }
      : VALOR_INICIAL
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.nombre_grupo.trim()) {
      setError('Ingresá el nombre o la familia');
      return;
    }
    if (Number(form.cupo_maximo) < 1) {
      setError('La cantidad de lugares debe ser al menos 1');
      return;
    }
    setLoading(true);
    try {
      await onCrear({
        nombre_grupo: form.nombre_grupo.trim(),
        telefono: form.telefono.trim() || null,
        cupo_maximo: Number(form.cupo_maximo),
      });
      if (!existente) setForm(VALOR_INICIAL);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Nombre / Familia *
          </label>
          <input
            className="input-base"
            placeholder="Familia García"
            value={form.nombre_grupo}
            onChange={(e) => set('nombre_grupo', e.target.value)}
            maxLength={150}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Teléfono (opcional)
          </label>
          <input
            className="input-base"
            placeholder="341 555 1234"
            value={form.telefono}
            onChange={(e) => set('telefono', e.target.value)}
            maxLength={30}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Cupo máximo *
          </label>
          <input
            type="number"
            min={1}
            className="input-base"
            value={form.cupo_maximo}
            onChange={(e) => set('cupo_maximo', e.target.value)}
            required
          />
        </div>
      </div>

      {error && <p className="text-sm text-rosa-600">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" className="btn-primario" disabled={loading}>
          {loading ? 'Guardando…' : existente ? 'Guardar cambios' : '+ Agregar invitado'}
        </button>
        {existente && (
          <button type="button" className="btn-secundario" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
