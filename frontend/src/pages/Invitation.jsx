import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import GlitterFondo from '../components/GlitterFondo.jsx';
import fondoInicioImg from './img/fondoInicio.png';
import fondoMedioImg from './img/fondo1.png';
import fondoFinalImg from './img/fondoFinal.png';

const API_URL = import.meta.env.VITE_API_URL || '/api';

/** Sección que aparece al hacer scroll (Intersection Observer vía Framer). */
function Seccion({ children, className = '', id }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

function useCuentaRegresiva(fechaIso) {
  const [restante, setRestante] = useState(() =>
    fechaIso ? new Date(fechaIso) - Date.now() : null
  );

  useEffect(() => {
    if (!fechaIso) return;
    const id = setInterval(
      () => setRestante(new Date(fechaIso) - Date.now()),
      1000
    );
    return () => clearInterval(id);
  }, [fechaIso]);

  if (restante === null || restante <= 0) return null;
  return {
    dias: Math.floor(restante / 86400000),
    horas: Math.floor((restante / 3600000) % 24),
    minutos: Math.floor((restante / 60000) % 60),
    segundos: Math.floor((restante / 1000) % 60),
  };
}

function formatearFecha(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatearHora(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function Invitation() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [estado, setEstado] = useState('cargando'); // cargando | ok | error
  const [mensajeError, setMensajeError] = useState('');

  // RSVP
  const [cantidad, setCantidad] = useState(1);
  const [restriccion, setRestriccion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [comprobante, setComprobante] = useState(null); // respuesta del backend
  const [errorRsvp, setErrorRsvp] = useState('');

  // Fase del fondo: 0 = inicio, 1 = medio, 2 = final (RSVP en adelante)
  const [fase, setFase] = useState(0);

  useEffect(() => {
    fetch(`${API_URL}/invitacion/${token}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Invitación no encontrada');
        setData(body);
        setEstado('ok');
        if (body.estado_confirmacion !== 'pendiente') {
          setCantidad(body.cantidad_confirmada);
          setRestriccion(body.restriccion_alimentaria || '');
          setComprobante(body);
        }
      })
      .catch((err) => {
        setMensajeError(err.message);
        setEstado('error');
      });
  }, [token]);

  const cuenta = useCuentaRegresiva(data?.evento?.fecha_evento);
  const nombre = data?.nombre_grupo;
  const cupo = data?.cupo_maximo ?? 0;
  const evento = data?.evento;

  // Cambio de fondo por scroll: 0 = portada, 1 = info, 2 = RSVP en adelante
  useEffect(() => {
    if (estado !== 'ok') return;

    let frame = 0;
    function calcularFase() {
      frame = 0;
      const umbral = window.innerHeight * 0.6;
      const rsvpTop =
        document.getElementById('rsvp')?.getBoundingClientRect().top ?? Infinity;
      const infoTop =
        document.getElementById('info')?.getBoundingClientRect().top ?? Infinity;

      let nueva;
      if (rsvpTop <= umbral) nueva = 2;
      else if (infoTop <= umbral) nueva = 1;
      else nueva = 0;

      setFase((prev) => (prev === nueva ? prev : nueva));
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(calcularFase);
    }

    calcularFase();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [estado]);

  const opciones = useMemo(
    () => Array.from({ length: cupo + 1 }, (_, i) => i),
    [cupo]
  );

  async function handleConfirmar(e) {
    e.preventDefault();
    setErrorRsvp('');
    setEnviando(true);
    try {
      const res = await fetch(`${API_URL}/invitacion/${token}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cantidad_confirmada: Number(cantidad),
          restriccion_alimentaria: restriccion.trim() || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'No se pudo confirmar');
      setComprobante(body);
    } catch (err) {
      setErrorRsvp(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (estado === 'cargando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-crema">
        <motion.p
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
          className="font-display text-2xl text-rosa-600"
        >
          Cargando tu invitación…
        </motion.p>
      </div>
    );
  }

  if (estado === 'error') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-crema px-6 text-center">
        <span className="text-5xl">🥀</span>
        <h1 className="font-display text-3xl text-rosa-800">Invitación no encontrada</h1>
        <p className="text-sm text-tinta/60">{mensajeError}</p>
        <p className="text-xs text-tinta/40">Verificá que el link esté completo.</p>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen"
      style={{
        '--img-inicio': `url(${fondoInicioImg})`,
        '--img-medio': `url(${fondoMedioImg})`,
        '--img-final': `url(${fondoFinalImg})`,
      }}
    >
      {/* Fondos por fase (detrás de todo: glitters quedan por delante) */}
      <div
        className="fondo-capa fondo-capa--inicio"
        style={{ opacity: 1 }} // base siempre visible: evita huecos en blanco
      />
      <div
        className="fondo-capa fondo-capa--medio"
        style={{ opacity: fase === 1 ? 1 : 0 }}
      />
      <div
        className="fondo-capa fondo-capa--final"
        style={{ opacity: fase === 2 ? 1 : 0 }}
      />

      {/* Glitters: siempre por delante de los fondos */}
      <GlitterFondo />

      {/* 1. Portada */}
      <header className="relative z-10 flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
        <GlitterFondo className="glitter-capa--hero" />
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1 }}
        >
          <p className="font-display text-lg italic text-rosa-600">
            Mis quince años
          </p>
          <h1 className="mt-2 font-display text-6xl font-semibold leading-tight text-rosa-800 sm:text-7xl">
            {evento?.quinceanera_nombre}
          </h1>
          <p className="mt-4 text-sm uppercase tracking-[0.3em] text-tinta/60">
            {formatearFecha(evento?.fecha_evento)}
          </p>
          <p className="mt-1 text-sm uppercase tracking-[0.3em] text-tinta/60">
            {formatearHora(evento?.fecha_evento)} hs
          </p>
        </motion.div>

        {cuenta && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="mt-10 flex gap-4"
          >
            {[
              ['Días', cuenta.dias],
              ['Horas', cuenta.horas],
              ['Min', cuenta.minutos],
              ['Seg', cuenta.segundos],
            ].map(([label, valor]) => (
              <div
                key={label}
                className="min-w-[70px] rounded-2xl border border-dorado-500/40 bg-white/70 px-3 py-3 backdrop-blur"
              >
                <p className="font-display text-3xl font-semibold text-rosa-800">
                  {String(valor).padStart(2, '0')}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-tinta/50">
                  {label}
                </p>
              </div>
            ))}
          </motion.div>
        )}

        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-8 text-2xl text-rosa-400"
        >
          ↓
        </motion.div>
      </header>

      <main className="relative z-10 mx-auto max-w-xl px-6 pb-24">
        {/* 2. Bienvenida personalizada */}
        <Seccion className="py-16 text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-dorado-600">
            Para vos
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-rosa-800">
            ¡{nombre}!
          </h2>
          <p className="mt-4 font-display text-2xl text-rosa-800">
            Con mucha alegría te invito a compartir este momento tan especial
            conmigo. ¡Espero que me puedas acompañar!
          </p>
        </Seccion>

        {/* 3. Información del evento */}
        <Seccion id="info" className="card card-suave space-y-5">
          <h2 className="titulo-seccion text-center text-2xl">
            Información del evento
          </h2>

          <div className="space-y-4 text-center">
            <div>
              <p className="text-xs uppercase tracking-widest text-tinta/40">Fecha</p>
              <p className="mt-4 font-display text-2xl text-rosa-800">
                <span className="capitalize">{formatearFecha(evento?.fecha_evento)}</span>
                <br />
                <span>{formatearHora(evento?.fecha_evento)} hs</span>
              </p>
            </div>

            {evento?.salon && (
              <div>
                <p className="text-xs uppercase tracking-widest text-tinta/40">Salón</p>
                <p className="mt-4 font-display text-2xl text-rosa-800">{evento.salon}</p>
                {evento.direccion && (
                  <p className="text-sm text-tinta/60">{evento.direccion}</p>
                )}
                {evento.mapa_url && (
                  <a
                    href={evento.mapa_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secundario mt-3"
                  >
                     Link Google Maps
                  </a>
                )}
              </div>
            )}

            {evento?.dress_code && (
              <div>
                <p className="text-xs uppercase tracking-widest text-tinta/40">
                  Dress code
                </p>
                <p className="mt-4 font-display text-2xl text-rosa-800">{evento.dress_code}</p>
              </div>
            )}
          </div>
        </Seccion>

        {/* 4. RSVP */}
        <Seccion id="rsvp" className="mt-10">
          <div className="card card-suave">
            <h2 className="titulo-seccion text-center text-2xl">
              Confirmá tu asistencia
            </h2>

            {comprobante ? (
              <div className="mt-6 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl"
                >
                  {comprobante.estado_confirmacion === 'confirmado' ? '🎉' : '💌'}
                </motion.div>
                <p className="mt-4 font-display text-2xl text-rosa-800">
                  {comprobante.estado_confirmacion === 'confirmado'
                    ? `¡Gracias! Confirmaste ${comprobante.cantidad_confirmada} de ${comprobante.cupo_maximo} personas`
                    : 'Registramos que no vas a asistir'}
                </p>
                {comprobante.estado_confirmacion === 'confirmado' &&
                  comprobante.restriccion_alimentaria && (
                    <p className="mt-2 text-sm text-dorado-600">
                      🍽 {comprobante.restriccion_alimentaria}
                    </p>
                  )}
                <p className="mt-3 text-xs text-tinta/50">
                  Podés cambiar tu respuesta volviendo a usar este mismo link.
                </p>
                <button
                  className="btn-secundario mt-4"
                  onClick={() => setComprobante(null)}
                >
                  Modificar respuesta
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmar} className="mt-5 space-y-4">
                <p className="text-center text-sm text-tinta/60">
                  Invitación válida para{' '}
                  <strong className="text-rosa-800">{cupo} personas</strong>
                </p>

                <div>
                  <label className="mb-1 block text-center text-xs font-medium text-tinta/60">
                    ¿Cuántos asistirán?
                  </label>
                  <select
                    className="input-base text-center"
                    value={cantidad}
                    onChange={(e) => setCantidad(Number(e.target.value))}
                  >
                    {opciones.map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'No voy a asistir' : `${n} ${n === 1 ? 'persona' : 'personas'}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-center text-xs font-medium text-tinta/60">
                    Restricciones alimentarias o alergias (opcional)
                  </label>
                  <input
                    className="input-base text-center"
                    placeholder="Ej: sin gluten, vegetariano…"
                    value={restriccion}
                    onChange={(e) => setRestriccion(e.target.value)}
                    maxLength={500}
                  />
                </div>

                {errorRsvp && (
                  <p className="text-center text-sm text-rosa-600">{errorRsvp}</p>
                )}

                <button
                  type="submit"
                  className="btn-primario w-full"
                  disabled={enviando}
                >
                  {enviando ? 'Enviando…' : 'Confirmar'}
                </button>
              </form>
            )}
          </div>
        </Seccion>

        <Seccion className="pt-10 text-center">
          <p className="font-display text-lg italic text-rosa-800">
            ¡Te esperamos!
          </p>
        </Seccion>
      </main>
    </div>
  );
}
