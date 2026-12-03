import { query, pool } from '../db.js';
import { nanoid } from 'nanoid';

const COLUMNS = `
  id, token, nombre_grupo, telefono, cupo_maximo,
  invitacion_enviada, fecha_envio, estado_confirmacion,
  cantidad_confirmada, restriccion_alimentaria, fecha_confirmacion, created_at
`;

/** Lista todos los invitados ordenados por fecha de creación. */
export async function findAll() {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM invitados ORDER BY created_at ASC`
  );
  return rows;
}

/** Busca un invitado por su token (para la pantalla pública). */
export async function findByToken(token) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM invitados WHERE token = $1`,
    [token]
  );
  return rows[0] || null;
}

/** Busca un invitado por id (UUID). */
export async function findById(id) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM invitados WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

/** Crea un invitado con un token aleatorio de 8 caracteres. */
export async function create({ nombre_grupo, telefono = null, cupo_maximo = 1 }) {
  // Reintento si por improbable colisión ya existiera el token
  for (let attempt = 0; attempt < 3; attempt++) {
    const token = nanoid(8);
    try {
      const { rows } = await query(
        `INSERT INTO invitados (token, nombre_grupo, telefono, cupo_maximo)
         VALUES ($1, $2, $3, $4)
         RETURNING ${COLUMNS}`,
        [token, nombre_grupo, telefono, cupo_maximo]
      );
      return rows[0];
    } catch (err) {
      if (err.code === '23505' && err.constraint === 'invitados_token_key') {
        continue; // token duplicado, generamos otro
      }
      throw err;
    }
  }
  throw new Error('No se pudo generar un token único para el invitado');
}

/** Actualiza datos del invitado (solo campos provistos). */
export async function update(id, data) {
  const fields = [];
  const values = [];
  let i = 1;

  for (const key of ['nombre_grupo', 'telefono', 'cupo_maximo']) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${i++}`);
      values.push(data[key]);
    }
  }
  if (fields.length === 0) return findById(id);

  values.push(id);
  const { rows } = await query(
    `UPDATE invitados SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING ${COLUMNS}`,
    values
  );
  return rows[0] || null;
}

/** Elimina un invitado. Devuelve true si se borró. */
export async function remove(id) {
  const { rowCount } = await query(`DELETE FROM invitados WHERE id = $1`, [id]);
  return rowCount > 0;
}

/** Marca la invitación como enviada (RF02). */
export async function markEnviado(id) {
  const { rows } = await query(
    `UPDATE invitados
     SET invitacion_enviada = TRUE, fecha_envio = NOW()
     WHERE id = $1
     RETURNING ${COLUMNS}`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Registra la confirmación de asistencia (RF03 / RF04).
 * - Valida 0 <= cantidad <= cupo_maximo contra el valor guardado en la fila.
 * - 0 → estado 'rechazado'; > 0 → estado 'confirmado'.
 * Permite actualizar si el invitado ya había confirmado antes.
 */
export async function confirmar(token, { cantidad_confirmada, restriccion_alimentaria = null }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT cupo_maximo FROM invitados WHERE token = $1 FOR UPDATE`,
      [token]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return null; // 404
    }

    const cupo = rows[0].cupo_maximo;
    if (!Number.isInteger(cantidad_confirmada) || cantidad_confirmada < 0 || cantidad_confirmada > cupo) {
      await client.query('ROLLBACK');
      const err = new Error(`La cantidad debe estar entre 0 y ${cupo}`);
      err.code = 'CUPO_INVALIDO';
      throw err;
    }

    const estado = cantidad_confirmada === 0 ? 'rechazado' : 'confirmado';
    const { rows: updated } = await client.query(
      `UPDATE invitados
       SET estado_confirmacion = $1,
           cantidad_confirmada = $2,
           restriccion_alimentaria = $3,
           fecha_confirmacion = NOW()
       WHERE token = $4
       RETURNING ${COLUMNS}`,
      [estado, cantidad_confirmada, restriccion_alimentaria, token]
    );

    await client.query('COMMIT');
    return updated[0];
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/**
 * KPIs del panel: totales calculados.
 * - total: personas según el cupo de todas las invitaciones (SUM(cupo_maximo)).
 * - enviados: cantidad de invitaciones enviadas (filas).
 * - confirmados: personas confirmadas (SUM(cantidad_confirmada)).
 */
export async function getTotales() {
  const { rows } = await query(`
    SELECT
      COALESCE(SUM(cupo_maximo), 0)::int                     AS total,
      COUNT(*) FILTER (WHERE invitacion_enviada)::int        AS enviados,
      COALESCE(SUM(cantidad_confirmada) FILTER (WHERE estado_confirmacion = 'confirmado'), 0)::int
                                                             AS confirmados
    FROM invitados
  `);
  return rows[0];
}

/** Restricciones alimentarias agrupadas con conteo (para el panel). */
export async function getRestriccionesAgrupadas() {
  const { rows } = await query(`
    SELECT
      NULLIF(TRIM(restriccion_alimentaria), '') AS restriccion,
      COUNT(*)::int AS cantidad
    FROM invitados
    WHERE estado_confirmacion = 'confirmado'
      AND restriccion_alimentaria IS NOT NULL
      AND TRIM(restriccion_alimentaria) <> ''
    GROUP BY 1
    ORDER BY 2 DESC
  `);
  return rows;
}

/** Filas planas para exportar a CSV (salón/catering). */
export async function exportCsvRows() {
  const { rows } = await query(`
    SELECT
      nombre_grupo, telefono, cupo_maximo, invitacion_enviada,
      estado_confirmacion, cantidad_confirmada,
      COALESCE(restriccion_alimentaria, '') AS restriccion_alimentaria,
      fecha_confirmacion, created_at
    FROM invitados
    ORDER BY created_at ASC
  `);
  return rows;
}
