const { v4: uuidv4 } = require('uuid');
const dayjs = require('dayjs');
const { query } = require('../db');

const BLOCKING_STATUSES = ['pending', 'confirmed', 'picked_up'];

async function listCars({ status, locationId, q }) {
  const conditions = [];
  const params = [];
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (locationId) {
    conditions.push('location_id = ?');
    params.push(locationId);
  }
  if (q) {
    conditions.push('(make LIKE ? OR model LIKE ? OR license_plate LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`SELECT * FROM cars ${where} ORDER BY make, model, year`, params);
}

async function getCarById(id) {
  const rows = await query('SELECT * FROM cars WHERE id = ? LIMIT 1', [id]);
  if (!rows[0]) return null;
  const car = rows[0];
  car.images = await query('SELECT * FROM car_images WHERE car_id = ? ORDER BY created_at DESC', [id]);
  return car;
}

async function createCar(payload) {
  const id = uuidv4();
  const {
    make, model, year, vin, licensePlate, dailyRate, status = 'available', locationId,
  } = payload;
  await query(
    `INSERT INTO cars (id, make, model, year, vin, license_plate, daily_rate, status, location_id)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [id, make, model, year, vin || null, licensePlate || null, dailyRate, status, locationId || null]
  );
  return getCarById(id);
}

async function updateCar(id, payload) {
  const fields = [];
  const params = [];
  const map = {
    make: 'make',
    model: 'model',
    year: 'year',
    vin: 'vin',
    licensePlate: 'license_plate',
    dailyRate: 'daily_rate',
    status: 'status',
    locationId: 'location_id',
  };
  for (const [key, column] of Object.entries(map)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(payload[key]);
    }
  }
  if (!fields.length) return getCarById(id);
  params.push(id);
  await query(`UPDATE cars SET ${fields.join(', ')} WHERE id = ?`, params);
  return getCarById(id);
}

async function deleteCar(id) {
  // Soft check: don't delete if there are any reservations referencing it
  const res = await query('SELECT COUNT(*) as cnt FROM reservations WHERE car_id = ?', [id]);
  if (res[0] && res[0].cnt > 0) {
    throw new Error('Cannot delete car with existing reservations');
  }
  await query('DELETE FROM car_images WHERE car_id = ?', [id]);
  await query('DELETE FROM cars WHERE id = ?', [id]);
}

async function addCarImage(carId, url) {
  const id = uuidv4();
  await query('INSERT INTO car_images (id, car_id, url) VALUES (?,?,?)', [id, carId, url]);
  return { id, carId, url };
}

async function findAvailableCars({ startDate, endDate, locationId }) {
  if (!dayjs(startDate).isValid() || !dayjs(endDate).isValid()) {
    throw new Error('Invalid dates');
  }
  const statuses = BLOCKING_STATUSES;
  const params = [];
  let locationFilter = '';
  if (locationId) {
    locationFilter = ' AND c.location_id = ?';
    params.push(locationId);
  }
  return query(
    `SELECT c.* FROM cars c
     WHERE c.status = 'available' ${locationFilter}
       AND NOT EXISTS (
         SELECT 1 FROM reservations r
         WHERE r.car_id = c.id
           AND r.status IN (${statuses.map(() => '?').join(',')})
           AND NOT (r.end_date <= ? OR r.start_date >= ?)
       )
     ORDER BY c.make, c.model, c.year`,
    [...params, ...statuses, endDate, startDate]
  );
}

async function isCarAvailable(carId, startDate, endDate) {
  const rows = await query(
    `SELECT 1 FROM reservations r
     WHERE r.car_id = ?
       AND r.status IN (${BLOCKING_STATUSES.map(() => '?').join(',')})
       AND NOT (r.end_date <= ? OR r.start_date >= ?)
     LIMIT 1`,
    [carId, ...BLOCKING_STATUSES, endDate, startDate]
  );
  return rows.length === 0;
}

module.exports = {
  listCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
  addCarImage,
  findAvailableCars,
  isCarAvailable,
};
