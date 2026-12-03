import { Router } from 'express';
import * as invitado from '../models/invitadoModel.js';
import * as eventConfig from '../models/eventConfigModel.js';
import * as brindis from '../models/invitadoBrindisModel.js';
import * as eventConfigBrindis from '../models/eventConfigBrindisModel.js';

const router = Router();

/**
 * GET /api/invitacion/:token
 * Devuelve datos del invitado + configuración del evento.
 * Público: no expone teléfono ni otros invitados.
 */
router.get('/invitacion/:token', async (req, res) => {
  try {
    const invitadoRow = await invitado.findByToken(req.params.token);
    if (!invitadoRow) {
      return res.status(404).json({ error: 'Invitación no encontrada' });
    }

    const evento = await eventConfig.get();

    res.json({
      nombre_grupo: invitadoRow.nombre_grupo,
      cupo_maximo: invitadoRow.cupo_maximo,
      estado_confirmacion: invitadoRow.estado_confirmacion,
      cantidad_confirmada: invitadoRow.cantidad_confirmada,
      restriccion_alimentaria: invitadoRow.restriccion_alimentaria,
      evento,
    });
  } catch (err) {
    console.error('[GET /invitacion/:token]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * POST /api/invitacion/:token/confirmar
 * Body: { cantidad_confirmada, restriccion_alimentaria? }
 * 0 → 'rechazado', > 0 → 'confirmado'. RF03 valida el cupo en el backend.
 */
router.post('/invitacion/:token/confirmar', async (req, res) => {
  try {
    const { cantidad_confirmada, restriccion_alimentaria } = req.body ?? {};

    if (!Number.isInteger(cantidad_confirmada)) {
      return res
        .status(400)
        .json({ error: 'cantidad_confirmada debe ser un número entero' });
    }
    if (restriccion_alimentaria !== undefined && restriccion_alimentaria !== null) {
      if (typeof restriccion_alimentaria !== 'string' || restriccion_alimentaria.length > 2000) {
        return res.status(400).json({ error: 'restricción alimentaria inválida' });
      }
    }

    const actualizado = await invitado.confirmar(req.params.token, {
      cantidad_confirmada,
      restriccion_alimentaria: restriccion_alimentaria?.trim() || null,
    });

    if (!actualizado) {
      return res.status(404).json({ error: 'Invitación no encontrada' });
    }

    res.json({
      ok: true,
      nombre_grupo: actualizado.nombre_grupo,
      cupo_maximo: actualizado.cupo_maximo,
      estado_confirmacion: actualizado.estado_confirmacion,
      cantidad_confirmada: actualizado.cantidad_confirmada,
      restriccion_alimentaria: actualizado.restriccion_alimentaria,
    });
  } catch (err) {
    if (err.code === 'CUPO_INVALIDO') {
      return res.status(400).json({ error: err.message });
    }
    console.error('[POST /invitacion/:token/confirmar]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * GET /api/brindis
 * Devuelve la configuración del evento de brindis para la página pública.
 */
router.get('/brindis', async (req, res) => {
  try {
    const evento = await eventConfigBrindis.get();
    if (!evento) {
      return res.status(404).json({ error: 'Brindis no configurado' });
    }
    res.json({ evento });
  } catch (err) {
    console.error('[GET /brindis]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * POST /api/brindis/registro
 * Body: { apellido, nombre, edad, dni, telefono }
 * Auto-registro con el link único. Pago arranca siempre en false.
 * DNI duplicado → 409.
 */
router.post('/brindis/registro', async (req, res) => {
  try {
    const { apellido, nombre, edad, dni, telefono } = req.body ?? {};

    const textoObligatorio = (v, max) =>
      typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;

    if (!textoObligatorio(apellido, 100)) {
      return res.status(400).json({ error: 'El apellido es obligatorio (máx. 100 caracteres)' });
    }
    if (!textoObligatorio(nombre, 100)) {
      return res.status(400).json({ error: 'El nombre es obligatorio (máx. 100 caracteres)' });
    }
    const edadNum = Number(edad);
    if (typeof edad === 'boolean' || !Number.isInteger(edadNum) || edadNum < 1 || edadNum > 120) {
      return res.status(400).json({ error: 'La edad debe ser un número entre 1 y 120' });
    }
    if (!textoObligatorio(dni, 20)) {
      return res.status(400).json({ error: 'El DNI es obligatorio (máx. 20 caracteres)' });
    }
    if (!textoObligatorio(telefono, 30)) {
      return res.status(400).json({ error: 'El teléfono es obligatorio (máx. 30 caracteres)' });
    }

    const nuevo = await brindis.create({
      apellido: apellido.trim(),
      nombre: nombre.trim(),
      edad: edadNum,
      dni: dni.trim(),
      telefono: telefono.trim(),
    });
    res.status(201).json(nuevo);
  } catch (err) {
    if (err.code === 'DNI_DUPLICADO') {
      return res.status(409).json({ error: err.message });
    }
    console.error('[POST /brindis/registro]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;
