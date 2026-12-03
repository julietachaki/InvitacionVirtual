import { useState } from 'react';

const VALOR_INICIAL = { apellido: '', nombre: '', edad: '', dni: '', telefono: '' };

/**
 * Formulario de invitado del brindis.
 * Se usa para editar desde el panel (existente) con los mismos 5 campos
 * que se piden en el auto-registro público.
 */
export default function BrindisForm({ existente, onGuardar, onCancelar }) {
  const [form, setForm] = useState(
    existente
      ? {
          apellido: existente.apellido,
          nombre: existente.nombre,
          edad: existente.edad,
          dni: existente.dni,
          telefono: existente.telefono,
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

    if (!form.apellido.trim() || !form.nombre.trim()) {
      setError('Apellido y nombre son obligatorios');
      return;
    }
    const edad = Number(form.edad);
    if (!Number.isInteger(edad) || edad < 1 || edad > 120) {
      setError('La edad debe ser un número entre 1 y 120');
      return;
    }
    if (!form.dni.trim() || !form.telefono.trim()) {
      setError('DNI y teléfono son obligatorios');
      return;
    }

    setLoading(true);
    try {
      await onGuardar({
        apellido: form.apellido.trim(),
        nombre: form.nombre.trim(),
        edad,
        dni: form.dni.trim(),
        telefono: form.telefono.trim(),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Apellido *
          </label>
          <input
            className="input-base"
            placeholder="García"
            value={form.apellido}
            onChange={(e) => set('apellido', e.target.value)}
            maxLength={100}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Nombre *
          </label>
          <input
            className="input-base"
            placeholder="Juan"
            value={form.nombre}
            onChange={(e) => set('nombre', e.target.value)}
            maxLength={100}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Edad *
          </label>
          <input
            type="number"
            min={1}
            max={120}
            className="input-base"
            value={form.edad}
            onChange={(e) => set('edad', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            DNI *
          </label>
          <input
            className="input-base"
            placeholder="30.123.456"
            value={form.dni}
            onChange={(e) => set('dni', e.target.value)}
            maxLength={20}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-tinta/60">
            Teléfono *
          </label>
          <input
            className="input-base"
            placeholder="341 555 1234"
            value={form.telefono}
            onChange={(e) => set('telefono', e.target.value)}
            maxLength={30}
            required
          />
        </div>
      </div>

      {error && <p className="text-sm text-rosa-600">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" className="btn-primario" disabled={loading}>
          {loading ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button type="button" className="btn-secundario" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
