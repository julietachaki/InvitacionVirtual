import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as invitado from '../models/invitadoModel.js';
import * as eventConfig from '../models/eventConfigModel.js';
import * as brindis from '../models/invitadoBrindisModel.js';
import * as eventConfigBrindis from '../models/eventConfigBrindisModel.js';
import { requireAuth, signAdminToken } from '../middleware/auth.js';

const router = Router();

// Limita intentos de login (RF01)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos, probá de nuevo más tarde' },
});

/**
 * POST /api/admin/login  { password }
 * Compara contra ADMIN_PASSWORD y devuelve un JWT de 7 días.
 */
router.post('/login', loginLimiter, (req, res) => {
  const { password } = req.body ?? {};

  if (typeof password !== 'string' || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Clave de acceso incorrecta' });
  }

  res.json({ token: signAdminToken() });
});

// --- A partir de acá, todo requiere Bearer JWT ---
router.use(requireAuth);

/** GET /api/admin/invitados → lista + totales + restricciones agrupadas */
router.get('/invitados', async (req, res) => {
  try {
    const [lista, totales, restricciones] = await Promise.all([
      invitado.findAll(),
      invitado.getTotales(),
      invitado.getRestriccionesAgrupadas(),
    ]);
    res.json({ invitados: lista, totales, restricciones });
  } catch (err) {
    console.error('[GET /admin/invitados]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** POST /api/admin/invitados → crea con token nanoid(8) */
router.post('/invitados', async (req, res) => {
  try {
    const { nombre_grupo, telefono, cupo_maximo } = req.body ?? {};

    if (!nombre_grupo || typeof nombre_grupo !== 'string' || !nombre_grupo.trim()) {
      return res.status(400).json({ error: 'El nombre/familia es obligatorio' });
    }
    if (nombre_grupo.trim().length > 150) {
      return res.status(400).json({ error: 'El nombre no puede superar 150 caracteres' });
    }
    const cupo = Number(cupo_maximo ?? 1);
    if (!Number.isInteger(cupo) || cupo < 1) {
      return res.status(400).json({ error: 'La cantidad de lugares debe ser al menos 1' });
    }
    if (telefono !== undefined && telefono !== null && String(telefono).length > 30) {
      return res.status(400).json({ error: 'Teléfono demasiado largo' });
    }

    const nuevo = await invitado.create({
      nombre_grupo: nombre_grupo.trim(),
      telefono: telefono?.trim() || null,
      cupo_maximo: cupo,
    });
    res.status(201).json(nuevo);
  } catch (err) {
    console.error('[POST /admin/invitados]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PATCH /api/admin/invitados/:id/enviado → marca invitacion_enviada (RF02) */
router.patch('/invitados/:id/enviado', async (req, res) => {
  try {
    const actualizado = await invitado.markEnviado(req.params.id);
    if (!actualizado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(actualizado);
  } catch (err) {
    console.error('[PATCH /admin/invitados/:id/enviado]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PUT /api/admin/invitados/:id → editar datos/cupos */
router.put('/invitados/:id', async (req, res) => {
  try {
    const { nombre_grupo, telefono, cupo_maximo } = req.body ?? {};
    const data = {};

    if (nombre_grupo !== undefined) {
      if (typeof nombre_grupo !== 'string' || !nombre_grupo.trim() || nombre_grupo.trim().length > 150) {
        return res.status(400).json({ error: 'Nombre inválido' });
      }
      data.nombre_grupo = nombre_grupo.trim();
    }
    if (telefono !== undefined) {
      if (String(telefono ?? '').length > 30) {
        return res.status(400).json({ error: 'Teléfono demasiado largo' });
      }
      data.telefono = telefono?.trim() || null;
    }
    if (cupo_maximo !== undefined) {
      const cupo = Number(cupo_maximo);
      if (!Number.isInteger(cupo) || cupo < 1) {
        return res.status(400).json({ error: 'La cantidad de lugares debe ser al menos 1' });
      }
      if (cupo < 0) {
        return res.status(400).json({ error: 'Cantidad inválida' });
      }
      data.cupo_maximo = cupo;
    }

    const actualizado = await invitado.update(req.params.id, data);
    if (!actualizado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(actualizado);
  } catch (err) {
    console.error('[PUT /admin/invitados/:id]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** DELETE /api/admin/invitados/:id */
router.delete('/invitados/:id', async (req, res) => {
  try {
    const borrado = await invitado.remove(req.params.id);
    if (!borrado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /admin/invitados/:id]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** GET /api/admin/event_config → datos del evento */
router.get('/event_config', async (req, res) => {
  try {
    const config = await eventConfig.get();
    if (!config) return res.status(404).json({ error: 'Configuración no encontrada' });
    res.json(config);
  } catch (err) {
    console.error('[GET /admin/event_config]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PUT /api/admin/event_config → actualizar datos del evento */
router.put('/event_config', async (req, res) => {
  try {
    const { quinceanera_nombre, fecha_evento, salon, direccion, mapa_url, dress_code, regalo_texto } =
      req.body ?? {};

    if (quinceanera_nombre !== undefined && (!quinceanera_nombre?.trim() || quinceanera_nombre.length > 150)) {
      return res.status(400).json({ error: 'Nombre de la quinceañera inválido' });
    }
    if (fecha_evento !== undefined && Number.isNaN(Date.parse(fecha_evento))) {
      return res.status(400).json({ error: 'Fecha de evento inválida' });
    }

    const actualizado = await eventConfig.update({
      quinceanera_nombre: quinceanera_nombre?.trim(),
      fecha_evento: fecha_evento ? new Date(fecha_evento).toISOString() : undefined,
      salon,
      direccion,
      mapa_url,
      dress_code,
      regalo_texto,
    });
    res.json(actualizado);
  } catch (err) {
    console.error('[PUT /admin/event_config]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** GET /api/admin/export → CSV de invitados (salón/catering) */
router.get('/export', async (req, res) => {
  try {
    const rows = await invitado.exportCsvRows();
    const headers = [
      'nombre_grupo',
      'telefono',
      'cupo_maximo',
      'invitacion_enviada',
      'estado_confirmacion',
      'cantidad_confirmada',
      'restriccion_alimentaria',
      'fecha_confirmacion',
      'created_at',
    ];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="invitados.csv"');
    res.send('\uFEFF' + csv); // BOM para Excel
  } catch (err) {
    console.error('[GET /admin/export]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** GET /api/admin/brindis/invitados → lista + totales del brindis */
router.get('/brindis/invitados', async (req, res) => {
  try {
    const [invitados, totales] = await Promise.all([
      brindis.findAll(),
      brindis.getTotales(),
    ]);
    res.json({ invitados, totales });
  } catch (err) {
    console.error('[GET /admin/brindis/invitados]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PATCH /api/admin/brindis/invitados/:id/pago → marca/desmarca el pago { pago: boolean } */
router.patch('/brindis/invitados/:id/pago', async (req, res) => {
  try {
    const { pago } = req.body ?? {};
    if (typeof pago !== 'boolean') {
      return res.status(400).json({ error: 'pago debe ser true o false' });
    }
    const actualizado = await brindis.setPago(req.params.id, pago);
    if (!actualizado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(actualizado);
  } catch (err) {
    console.error('[PATCH /admin/brindis/invitados/:id/pago]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PUT /api/admin/brindis/invitados/:id → editar datos del invitado del brindis */
router.put('/brindis/invitados/:id', async (req, res) => {
  try {
    const { apellido, nombre, edad, dni, telefono } = req.body ?? {};
    const data = {};

    const textoObligatorio = (v, max) =>
      typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;

    if (apellido !== undefined) {
      if (!textoObligatorio(apellido, 100)) {
        return res.status(400).json({ error: 'Apellido inválido' });
      }
      data.apellido = apellido.trim();
    }
    if (nombre !== undefined) {
      if (!textoObligatorio(nombre, 100)) {
        return res.status(400).json({ error: 'Nombre inválido' });
      }
      data.nombre = nombre.trim();
    }
    if (edad !== undefined) {
      const edadNum = Number(edad);
      if (typeof edad === 'boolean' || !Number.isInteger(edadNum) || edadNum < 1 || edadNum > 120) {
        return res.status(400).json({ error: 'La edad debe ser un número entre 1 y 120' });
      }
      data.edad = edadNum;
    }
    if (dni !== undefined) {
      if (!textoObligatorio(dni, 20)) {
        return res.status(400).json({ error: 'DNI inválido' });
      }
      data.dni = dni.trim();
    }
    if (telefono !== undefined) {
      if (!textoObligatorio(telefono, 30)) {
        return res.status(400).json({ error: 'Teléfono inválido' });
      }
      data.telefono = telefono.trim();
    }

    const actualizado = await brindis.update(req.params.id, data);
    if (!actualizado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(actualizado);
  } catch (err) {
    if (err.code === 'DNI_DUPLICADO') {
      return res.status(409).json({ error: err.message });
    }
    console.error('[PUT /admin/brindis/invitados/:id]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** DELETE /api/admin/brindis/invitados/:id */
router.delete('/brindis/invitados/:id', async (req, res) => {
  try {
    const borrado = await brindis.remove(req.params.id);
    if (!borrado) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /admin/brindis/invitados/:id]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** GET /api/admin/brindis/event_config → datos del evento de brindis */
router.get('/brindis/event_config', async (req, res) => {
  try {
    const config = await eventConfigBrindis.get();
    if (!config) return res.status(404).json({ error: 'Configuración no encontrada' });
    res.json(config);
  } catch (err) {
    console.error('[GET /admin/brindis/event_config]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** PUT /api/admin/brindis/event_config → actualizar datos del evento de brindis */
router.put('/brindis/event_config', async (req, res) => {
  try {
    const { fecha_evento, salon, direccion, mapa_url, dress_code } = req.body ?? {};

    if (fecha_evento !== undefined && Number.isNaN(Date.parse(fecha_evento))) {
      return res.status(400).json({ error: 'Fecha de brindis inválida' });
    }

    const actualizado = await eventConfigBrindis.update({
      fecha_evento: fecha_evento ? new Date(fecha_evento).toISOString() : undefined,
      salon,
      direccion,
      mapa_url,
      dress_code,
    });
    res.json(actualizado);
  } catch (err) {
    console.error('[PUT /admin/brindis/event_config]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/** GET /api/admin/brindis/export → CSV de invitados del brindis (incluye pago true/false) */
router.get('/brindis/export', async (req, res) => {
  try {
    const rows = await brindis.exportCsvRows();
    const headers = ['apellido', 'nombre', 'edad', 'dni', 'telefono', 'pago'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="invitados_brindis.csv"');
    res.send('\uFEFF' + csv); // BOM para Excel
  } catch (err) {
    console.error('[GET /admin/brindis/export]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;
