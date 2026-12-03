import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import InvitadoForm from './InvitadoForm.jsx';

function BadgeEstado({ invitado }) {
  if (invitado.estado_confirmacion === 'confirmado') {
    return (
      <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-800">
        Confirmado: {invitado.cantidad_confirmada} de {invitado.cupo_maximo}
      </span>
    );
  }
  if (invitado.estado_confirmacion === 'rechazado') {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
        No asiste
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-rosa-100 px-2.5 py-1 text-xs font-medium text-rosa-600">
      Pendiente
    </span>
  );
}

function BadgeEnviado({ enviado }) {
  return enviado ? (
    <span className="inline-flex items-center rounded-full bg-dorado-500/15 px-2.5 py-1 text-xs font-medium text-dorado-600">
      Enviado
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-dashed border-tinta/30 px-2.5 py-1 text-xs text-tinta/50">
      Sin enviar
    </span>
  );
}

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'sin_enviar', label: 'Sin enviar' },
  { id: 'enviados_sin_confirmar', label: 'Enviados sin confirmar' },
  { id: 'confirmados', label: 'Confirmados' },
];

function aplicarFiltro(lista, filtro) {
  switch (filtro) {
    case 'sin_enviar':
      return lista.filter((i) => !i.invitacion_enviada);
    case 'enviados_sin_confirmar':
      return lista.filter(
        (i) => i.invitacion_enviada && i.estado_confirmacion === 'pendiente'
      );
    case 'confirmados':
      return lista.filter((i) => i.estado_confirmacion === 'confirmado');
    default:
      return lista;
  }
}

export default function InvitadoList({
  invitados,
  onMarcarEnviado,
  onEditar,
  onBorrar,
  onCrear,
}) {
  const [filtro, setFiltro] = useState('todos');
  const [editando, setEditando] = useState(null);
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(null);

  const visibles = aplicarFiltro(invitados, filtro);
  // Base pública del link: VITE_PUBLIC_BASE_URL (.env) o el origen actual
  const baseLink =
    import.meta.env.VITE_PUBLIC_BASE_URL || window.location.origin;

  async function handleEnviar(inv) {
    await onMarcarEnviado(inv.id); // PATCH .../enviado primero (RF02)
    const url = `${baseLink}/i/${inv.token}`;
    const mensaje = `¡Hola ${inv.nombre_grupo}! Te invitamos a celebrar con nosotros. Acá está tu invitación: ${url}`;

    const puedeWhatsApp = inv.telefono;
    const opcion = puedeWhatsApp
      ? window.confirm(
          'Aceptá para copiar el link.\n\nCancelá para abrir WhatsApp con el mensaje listo.'
        )
      : true;

    if (opcion) {
      try {
        await navigator.clipboard.writeText(url);
        alert('Link copiado al portapapeles ✓');
      } catch {
        window.prompt('Copiá el link:', url);
      }
    } else {
      const telefono = inv.telefono.replace(/\D/g, '');
      window.open(
        `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`,
        '_blank'
      );
    }
  }

  return (
    <div>
      {/* Filtros */}
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltro(f.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              filtro === f.id
                ? 'bg-rosa-600 text-white'
                : 'border border-rosa-200 bg-white text-tinta/60 hover:border-rosa-400'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visibles.length === 0 && (
        <p className="py-8 text-center text-sm text-tinta/50">
          No hay invitados en este filtro.
        </p>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {visibles.map((inv) => (
            <motion.li
              key={inv.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              className="card"
            >
              {editando === inv.id ? (
                <InvitadoForm
                  existente={inv}
                  onCrear={async (data) => {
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
                        {inv.nombre_grupo}
                      </p>
                      <BadgeEnviado enviado={inv.invitacion_enviada} />
                      <BadgeEstado invitado={inv} />
                    </div>
                    <p className="mt-1 truncate text-sm text-tinta/60">
                      {inv.telefono || 'Sin teléfono'} · Cupo: {inv.cupo_maximo}
                    </p>
                    {inv.restriccion_alimentaria && (
                      <p className="mt-1 text-sm text-dorado-600">
                        🍽 {inv.restriccion_alimentaria}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button className="btn-primario !px-4 !py-2 text-xs"
                      onClick={() => handleEnviar(inv)}
                    >
                      {inv.invitacion_enviada ? 'Reenviar / Copiar link' : 'Enviar / Copiar link'}
                    </button>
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
    </div>
  );
}
