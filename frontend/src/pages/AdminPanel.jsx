import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, clearToken, getToken } from '../api/client.js';
import KpiCard from '../components/KpiCard.jsx';
import InvitadoForm from '../components/InvitadoForm.jsx';
import InvitadoList from '../components/InvitadoList.jsx';
import EventConfigForm from '../components/EventConfigForm.jsx';
import BrindisList from '../components/BrindisList.jsx';

const CAMPOS_EVENTO_BRINDIS = [
  { key: 'fecha_evento', label: 'Fecha y hora del brindis', type: 'datetime-local', requerido: true },
  { key: 'salon', label: 'Lugar / salón', type: 'text' },
  { key: 'direccion', label: 'Dirección', type: 'text' },
  { key: 'mapa_url', label: 'Link de Google Maps', type: 'url' },
  { key: 'dress_code', label: 'Dress code', type: 'text' },
];

export default function AdminPanel() {
  const [data, setData] = useState(null); // { invitados, totales, restricciones } — cena
  const [config, setConfig] = useState(null); // evento cena
  const [brindisData, setBrindisData] = useState(null); // { invitados, totales } — brindis
  const [brindisConfig, setBrindisConfig] = useState(null); // evento brindis
  const [error, setError] = useState('');
  const [eventoActivo, setEventoActivo] = useState('cena'); // cena | brindis
  const [pestania, setPestania] = useState('invitados'); // invitados | evento | brindis_invitados | brindis_evento
  const navigate = useNavigate();

  async function cargar() {
    try {
      const res = await api('/admin/invitados');
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function cargarBrindis() {
    try {
      const res = await api('/admin/brindis/invitados');
      setBrindisData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    cargar();
    cargarBrindis();
    api('/admin/event_config').then(setConfig).catch((e) => setError(e.message));
    api('/admin/brindis/event_config')
      .then(setBrindisConfig)
      .catch((e) => setError(e.message));
  }, []);

  function logout() {
    clearToken();
    navigate('/admin/login', { replace: true });
  }

  function cambiarEvento(activo) {
    setEventoActivo(activo);
    setPestania(activo === 'brindis' ? 'brindis_invitados' : 'invitados');
  }

  const baseLink = import.meta.env.VITE_PUBLIC_BASE_URL || window.location.origin;
  const linkBrindis = `${baseLink}/brindis`;

  async function copiarLinkBrindis() {
    try {
      await navigator.clipboard.writeText(linkBrindis);
      alert('Link del brindis copiado al portapapeles ✓');
    } catch {
      window.prompt('Copiá el link del brindis:', linkBrindis);
    }
  }

  async function exportarCsv() {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || '/api'}/admin/export`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      if (!res.ok) throw new Error('No se pudo exportar');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'invitados.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportarCsvBrindis() {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || '/api'}/admin/brindis/export`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      if (!res.ok) throw new Error('No se pudo exportar');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'invitados_brindis.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalRestricciones = data?.restricciones?.length || 0;

  return (
    <div className="min-h-screen bg-crema">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-rosa-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <h1 className="font-display text-2xl font-semibold text-rosa-800">
            🌸 Panel de invitados
          </h1>

          {/* Switch Cena / Brindis */}
          <div className="flex rounded-full border border-rosa-200 bg-white p-1">
            {[
              { id: 'cena', label: 'Cena' },
              { id: 'brindis', label: 'Brindis' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => cambiarEvento(t.id)}
                className={`rounded-full px-5 py-1.5 text-sm font-medium transition ${
                  eventoActivo === t.id
                    ? 'bg-rosa-600 text-white shadow'
                    : 'text-tinta/60 hover:text-rosa-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button onClick={logout} className="text-sm text-tinta/50 hover:text-rosa-600">
            Salir
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* ==================== CENA ==================== */}
        {eventoActivo === 'cena' && (
          <>
            {/* KPIs */}
            {data && (
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard
                  icono="👥"
                  etiqueta="Total invitados (personas)"
                  valor={data.totales.total}
                />
                <KpiCard
                  icono="✉️"
                  etiqueta="Invitaciones enviadas"
                  valor={data.totales.enviados}
                />
                <KpiCard
                  icono="✅"
                  etiqueta="Confirmados (personas)"
                  valor={data.totales.confirmados}
                />
              </div>
            )}

            {/* Restricciones alimentarias agrupadas */}
            {totalRestricciones > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="card mt-4"
              >
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-tinta/50">
                  🍽 Restricciones alimentarias
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {data.restricciones.map((r) => (
                    <li
                      key={r.restriccion}
                      className="rounded-full bg-rosa-100 px-3 py-1 text-sm text-rosa-800"
                    >
                      {r.restriccion} <span className="font-semibold">×{r.cantidad}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* Pestañas */}
            <div className="mt-6 flex gap-2 border-b border-rosa-200">
              {[
                { id: 'invitados', label: 'Invitados' },
                { id: 'evento', label: 'Datos del evento' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setPestania(t.id)}
                  className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
                    pestania === t.id
                      ? 'border-rosa-600 text-rosa-600'
                      : 'border-transparent text-tinta/50 hover:text-tinta'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {pestania === 'invitados' && (
              <div className="mt-6 space-y-6">
                {/* Alta */}
                <section className="card">
                  <h2 className="titulo-seccion mb-4 text-xl">Agregar invitado</h2>
                  <InvitadoForm onCrear={async (nuevo) => {
                    await api('/admin/invitados', { method: 'POST', body: nuevo });
                    await cargar();
                  }} />
                </section>

                {/* Listado */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="titulo-seccion text-xl">
                      Listado ({data?.invitados?.length ?? 0})
                    </h2>
                    <button onClick={exportarCsv} className="btn-dorado text-xs">
                      ⬇ Exportar CSV
                    </button>
                  </div>
                  {data && (
                    <InvitadoList
                      invitados={data.invitados}
                      onMarcarEnviado={async (id) => {
                        await api(`/admin/invitados/${id}/enviado`, { method: 'PATCH' });
                        await cargar();
                      }}
                      onEditar={async (id, cambios) => {
                        await api(`/admin/invitados/${id}`, { method: 'PUT', body: cambios });
                        await cargar();
                      }}
                      onBorrar={async (id) => {
                        await api(`/admin/invitados/${id}`, { method: 'DELETE' });
                        await cargar();
                      }}
                    />
                  )}
                </section>
              </div>
            )}

            {pestania === 'evento' && (
              <section className="card mt-6">
                <h2 className="titulo-seccion mb-4 text-xl">Datos del evento</h2>
                {config && (
                  <EventConfigForm
                    config={config}
                    onGuardar={async (datos) => {
                      const actualizado = await api('/admin/event_config', {
                        method: 'PUT',
                        body: datos,
                      });
                      setConfig(actualizado);
                    }}
                  />
                )}
              </section>
            )}
          </>
        )}

        {/* ==================== BRINDIS ==================== */}
        {eventoActivo === 'brindis' && (
          <>
            {/* KPIs */}
            {brindisData && (
              <div className="grid gap-4 sm:grid-cols-2">
                <KpiCard
                  icono="🥂"
                  etiqueta="Registrados en el brindis"
                  valor={brindisData.totales.total}
                />
                <KpiCard
                  icono="💰"
                  etiqueta="Pagaron"
                  valor={brindisData.totales.pagados}
                />
              </div>
            )}

            {/* Link único */}
            <div className="card mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-tinta/50">
                  🔗 Link único de registro
                </h2>
                <p className="mt-1 truncate text-sm text-tinta/70">{linkBrindis}</p>
              </div>
              <button onClick={copiarLinkBrindis} className="btn-dorado text-xs">
                Copiar link
              </button>
            </div>

            {/* Pestañas brindis */}
            <div className="mt-6 flex gap-2 border-b border-rosa-200">
              {[
                { id: 'brindis_invitados', label: 'Invitados brindis' },
                { id: 'brindis_evento', label: 'Datos evento Brindis' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setPestania(t.id)}
                  className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
                    pestania === t.id
                      ? 'border-rosa-600 text-rosa-600'
                      : 'border-transparent text-tinta/50 hover:text-tinta'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {pestania === 'brindis_invitados' && (
              <section className="mt-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="titulo-seccion text-xl">
                    Listado ({brindisData?.invitados?.length ?? 0})
                  </h2>
                  <button onClick={exportarCsvBrindis} className="btn-dorado text-xs">
                    ⬇ Exportar CSV
                  </button>
                </div>
                {brindisData && (
                  <BrindisList
                    invitados={brindisData.invitados}
                    onCambiarPago={async (id, pago) => {
                      await api(`/admin/brindis/invitados/${id}/pago`, {
                        method: 'PATCH',
                        body: { pago },
                      });
                      await cargarBrindis();
                    }}
                    onEditar={async (id, cambios) => {
                      await api(`/admin/brindis/invitados/${id}`, {
                        method: 'PUT',
                        body: cambios,
                      });
                      await cargarBrindis();
                    }}
                    onBorrar={async (id) => {
                      await api(`/admin/brindis/invitados/${id}`, { method: 'DELETE' });
                      await cargarBrindis();
                    }}
                  />
                )}
              </section>
            )}

            {pestania === 'brindis_evento' && (
              <section className="card mt-6">
                <h2 className="titulo-seccion mb-4 text-xl">Datos evento Brindis</h2>
                {brindisConfig && (
                  <EventConfigForm
                    config={brindisConfig}
                    campos={CAMPOS_EVENTO_BRINDIS}
                    onGuardar={async (datos) => {
                      const actualizado = await api('/admin/brindis/event_config', {
                        method: 'PUT',
                        body: datos,
                      });
                      setBrindisConfig(actualizado);
                    }}
                  />
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
