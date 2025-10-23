const { z } = require('../utils/validate');
const reservations = require('../services/reservations');

const createSchema = z.object({
  carId: z.string().uuid(),
  start_date: z.string(),
  end_date: z.string(),
  pickup_location_id: z.string().uuid().optional(),
  dropoff_location_id: z.string().uuid().optional(),
  notes: z.string().max(500).optional(),
});

async function create(req, res) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid data', details: parsed.error.flatten() });
  try {
    const r = await reservations.createReservation({
      userId: req.user.id,
      carId: parsed.data.carId,
      startDate: parsed.data.start_date,
      endDate: parsed.data.end_date,
      pickupLocationId: parsed.data.pickup_location_id,
      dropoffLocationId: parsed.data.dropoff_location_id,
      notes: parsed.data.notes,
    });
    return res.status(201).json(r);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function list(req, res) {
  const { status, mine, start_date, end_date } = req.query;
  const items = await reservations.listReservations({
    userId: req.user?.id,
    mine: mine === 'true',
    status,
    startDate: start_date,
    endDate: end_date,
  });
  return res.json(items);
}

async function get(req, res) {
  const r = await reservations.getReservationById(req.params.id);
  if (!r) return res.status(404).json({ error: 'Not found' });
  return res.json(r);
}

async function confirm(req, res) {
  try {
    const r = await reservations.changeStatus(req.params.id, 'confirmed');
    return res.json(r);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function cancel(req, res) {
  try {
    const r = await reservations.changeStatus(req.params.id, 'cancelled');
    return res.json(r);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function pickup(req, res) {
  try {
    const r = await reservations.changeStatus(req.params.id, 'picked_up');
    return res.json(r);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function returned(req, res) {
  try {
    const r = await reservations.changeStatus(req.params.id, 'returned');
    return res.json(r);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function price(req, res) {
  const schema = z.object({ carId: z.string().uuid(), start_date: z.string(), end_date: z.string() });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid data', details: parsed.error.flatten() });
  try {
    const p = await reservations.computePrice(parsed.data.carId, parsed.data.start_date, parsed.data.end_date);
    return res.json(p);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

module.exports = { create, list, get, confirm, cancel, pickup, returned, price };
