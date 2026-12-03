import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BrindisForm from './BrindisForm.jsx';

/**
 * Listado de invitados del brindis.
 * Cada fila tiene la casilla de pago (arranca en false, solo el panel la
 * puede pasar a true) y las acciones editar / borrar.
 */
export default function BrindisList({ invitados, onCambiarPago, onEditar, onBorrar }) {
  const [editando, setEditando] = useState(null);
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(null);
  const [guardandoId, setGuardandoId] = useState(null);

  async function togglePago(inv) {
    setGuardandoId(inv.id);
    try {
      await onCambiarPago(inv.id, !inv.pago);
    } finally {
      setGuardandoId(null);
    }
  }

  if (invitados.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-tinta/50">
        Todavía no hay invitados registrados en el brindis.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      <AnimatePresence initial={false}>
        {invitados.map((inv) => (
          <motion.li
            key={inv.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="card"
          >
            {editando === inv.id ? (
              <BrindisForm
                existente={inv}
                onGuardar={async (data) => {
                  await onEditar(inv.id, data);
                  setEditando(null);
                }}
                onCancelar={() => setEditando(null)}
              />
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-xl font-semibold text-rosa-800">
                      {inv.apellido}, {inv.nombre}
                    </p>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                        inv.pago
                          ? 'bg-green-100 text-green-800'
                          : 'bg-rosa-100 text-rosa-600'
                      }`}
                    >
                      {inv.pago ? 'Pagó' : 'Sin pagar'}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-tinta/60">
                    {inv.edad} años · DNI {inv.dni} · {inv.telefono}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Casilla de pago: única forma de marcar el pago */}
                  <label className="flex cursor-pointer select-none items-center gap-2 rounded-lg border border-rosa-200 bg-white px-3 py-2 text-sm text-tinta/70">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-green-600"
                      checked={inv.pago}
                      disabled={guardandoId === inv.id}
                      onChange={() => togglePago(inv)}
                    />
                    Pagó
                  </label>

                  <button
                    className="btn-secundario !px-4 !py-2 text-xs"
                    onClick={() => setEditando(inv.id)}
                  >
                    Editar
                  </button>

                  {confirmandoBorrado === inv.id ? (
                    <button
                      className="rounded-full bg-red-600 px-4 py-2 text-xs font-medium text-white"
                      onClick={() => {
                        onBorrar(inv.id);
                        setConfirmandoBorrado(null);
                      }}
                    >
                      ¿Seguro? Sí, borrar
                    </button>
                  ) : (
                    <button
                      className="rounded-full border border-red-200 px-4 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                      onClick={() => setConfirmandoBorrado(inv.id)}
                    >
                      Borrar
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
