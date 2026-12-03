import { query } from '../db.js';

const COLUMNS = `
  id, apellido, nombre, edad, dni, telefono, pago, created_at
`;

/** Lista todos los invitados del brindis ordenados por fecha de registro. */
export async function findAll() {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM invitados_brindis ORDER BY created_at ASC`
  );
  return rows;
}

/** Busca un invitado del brindis por id (UUID). */
export async function findById(id) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM invitados_brindis WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Crea un invitado del brindis con pago = false.
 * Lanza err.code = 'DNI_DUPLICADO' si el DNI ya estaba registrado.
 */
export async function create({ apellido, nombre, edad, dni, telefono }) {
  try {
    const { rows } = await query(
      `INSERT INTO invitados_brindis (apellido, nombre, edad, dni, telefono)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [apellido, nombre, edad, dni, telefono]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      const e = new Error('Ya estás registrado con ese DNI');
      e.code = 'DNI_DUPLICADO';
      throw e;
    }
    throw err;
  }
}

/** Actualiza datos del invitado del brindis (solo campos provistos). */
export async function update(id, data) {
  const fields = [];
  const values = [];
  let i = 1;

  for (const key of ['apellido', 'nombre', 'edad', 'dni', 'telefono']) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${i++}`);
      values.push(data[key]);
    }
  }
  if (fields.length === 0) return findById(id);

  values.push(id);
  try {
    const { rows } = await query(
      `UPDATE invitados_brindis SET ${fields.join(', ')} WHERE id = $${i}
       RETURNING ${COLUMNS}`,
      values
    );
    return rows[0] || null;
  } catch (err) {
    if (err.code === '23505') {
      const e = new Error('Ya existe otro invitado con ese DNI');
      e.code = 'DNI_DUPLICADO';
      throw e;
    }
    throw err;
  }
}

/** Elimina un invitado del brindis. Devuelve true si se borró. */
export async function remove(id) {
  const { rowCount } = await query(
    `DELETE FROM invitados_brindis WHERE id = $1`,
    [id]
  );
  return rowCount > 0;
}

/** Marca o desmarca el pago (solo desde el panel admin). */
export async function setPago(id, pago) {
  const { rows } = await query(
    `UPDATE invitados_brindis
     SET pago = $1
     WHERE id = $2
     RETURNING ${COLUMNS}`,
    [pago, id]
  );
  return rows[0] || null;
}

/** Totales del panel de brindis. */
export async function getTotales() {
  const { rows } = await query(`
    SELECT
      COUNT(*)::int              AS total,
      COUNT(*) FILTER (WHERE pago)::int AS pagados
    FROM invitados_brindis
  `);
  return rows[0];
}

/** Filas planas para exportar a CSV del brindis. */
export async function exportCsvRows() {
  const { rows } = await query(`
    SELECT apellido, nombre, edad, dni, telefono, pago
    FROM invitados_brindis
    ORDER BY created_at ASC
  `);
  return rows;
}
