import { query } from '../db.js';

const COLUMNS = `
  id, fecha_evento, salon, direccion, mapa_url, dress_code,
  created_at, updated_at
`;

/** Devuelve la configuración del evento de brindis (fila única id = 1). */
export async function get() {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM event_config_brindis WHERE id = 1`
  );
  return rows[0] || null;
}

/** Actualiza la configuración del brindis. Solo campos provistos. */
export async function update(data) {
  const fields = [];
  const values = [];
  let i = 1;

  for (const key of ['fecha_evento', 'salon', 'direccion', 'mapa_url', 'dress_code']) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${i++}`);
      values.push(data[key]);
    }
  }
  if (fields.length === 0) return get();

  const { rows } = await query(
    `UPDATE event_config_brindis
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = 1
     RETURNING ${COLUMNS}`,
    values
  );
  return rows[0] || null;
}
