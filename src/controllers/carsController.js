const { z } = require('../utils/validate');
const cars = require('../services/cars');

const carCreateSchema = z.object({
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  vin: z.string().optional(),
  licensePlate: z.string().optional(),
  dailyRate: z.number().positive(),
  status: z.enum(['available', 'unavailable', 'maintenance']).optional(),
  locationId: z.string().uuid().optional(),
});

const carUpdateSchema = carCreateSchema.partial();

async function list(req, res) {
  const { status, locationId, q } = req.query;
  const items = await cars.listCars({ status, locationId, q });
  res.json(items);
}

async function get(req, res) {
  const car = await cars.getCarById(req.params.id);
  if (!car) return res.status(404).json({ error: 'Not found' });
  return res.json(car);
}

async function create(req, res) {
  const parse = carCreateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const car = await cars.createCar(parse.data);
  return res.status(201).json(car);
}

async function update(req, res) {
  const parse = carUpdateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const updated = await cars.updateCar(req.params.id, parse.data);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  return res.json(updated);
}

async function remove(req, res) {
  await cars.deleteCar(req.params.id);
  return res.status(204).send();
}

async function available(req, res) {
  const schema = z.object({
    start_date: z.string(),
    end_date: z.string(),
    location_id: z.string().uuid().optional(),
  });
  const parse = schema.safeParse(req.query);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const { start_date, end_date, location_id } = parse.data;
  const items = await cars.findAvailableCars({ startDate: start_date, endDate: end_date, locationId: location_id });
  return res.json(items);
}

async function addImage(req, res) {
  const schema = z.object({ url: z.string().url() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const img = await cars.addCarImage(req.params.id, parse.data.url);
  return res.status(201).json(img);
}

module.exports = { list, get, create, update, remove, available, addImage };
