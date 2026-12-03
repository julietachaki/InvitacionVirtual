import { useMemo } from 'react';
import brillosImg from '../pages/img/brillos.png';

/**
 * Fondo de destellos (brillitos.png) para la invitación.
 * - Capa 1: destellos que caen hasta el fondo (nieve dorada/blanca).
 * - Capa 2: destellos que flotan y parpadean.
 *
 * Fluidez: sin `filter: drop-shadow` (se reemplaza por un halo en
 * radial-gradient dentro del envoltorio) y con el envoltorio separando
 * traslación (transform) de escala (propiedad scale) para que no se pisen.
 * Contenedor fixed + pointer-events none + z-index 0 (contenido en z-10).
 */

// Determinístico para que no cambie entre renders (useMemo)
function rnd(seed) {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
}

function crearParticulas(cantidad, tipo, semilla) {
  return Array.from({ length: cantidad }, (_, i) => {
    const s = semilla + i;
    return {
      id: `${tipo}-${i}`,
      tipo,
      x: rnd(s) * 100, // % del ancho
      size: tipo === 'caer' ? 16 + rnd(s + 100) * 26 : 14 + rnd(s + 100) * 20,
      delay: tipo === 'caer' ? -(rnd(s + 200) * 30) : -(rnd(s + 200) * 8),
      dur: tipo === 'caer' ? 16 + rnd(s + 300) * 16 : 4 + rnd(s + 300) * 5,
      drift: (rnd(s + 400) - 0.5) * 140, // px de ondulación horizontal
      duracionTwinkle: 3 + rnd(s + 500) * 4,
      rotacion: (rnd(s + 600) - 0.5) * 60, // grados de inclinación
    };
  });
}

export default function GlitterFondo({ className = '' }) {
  const particulas = useMemo(
    () => [...crearParticulas(16, 'caer', 1), ...crearParticulas(8, 'flotar', 50)],
    []
  );

  return (
    <div className={`glitter-capa ${className}`} aria-hidden="true">
      {particulas.map((p) => (
        <span
          key={p.id}
          className={`glitter-particula ${p.tipo === 'caer' ? 'glitter-caer' : 'glitter-flotar'}`}
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size,
            '--rot': `${p.rotacion}deg`,
            animationDuration:
              p.tipo === 'caer'
                ? `${p.dur}s`
                : `${p.dur}s, ${p.duracionTwinkle}s`,
            animationDelay:
              p.tipo === 'caer'
                ? `${p.delay}s`
                : `${p.delay}s, ${p.delay / 2}s`,
            '--drift': `${p.drift}px`,
          }}
        >
          {/* Halo dorado: radial-gradient estático, sin filter (barato por frame) */}
          <span className="glitter-halo" />
          <img src={brillosImg} alt="" draggable={false} />
        </span>
      ))}
    </div>
  );
}
