const { v4: uuidv4 } = require('uuid');
const dayjs = require('dayjs');
const { query, withTransaction } = require('../db');
const cars = require('./cars');

const ALLOWED_STATUS = ['pending', 'confirmed', 'picked_up', 'returned', 'cancelled', 'no_show'];

function daysBetween(startDate, endDate) {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  if (!start.isValid() || !end.isValid()) throw new Error('Invalid dates');
  const diff = end.startOf('day').diff(start.startOf('day'), 'day');
  if (diff <= 0) throw new Error('End date must be after start date');
  return diff; // nights charged (typical day-based pricing)
}

async function computePrice(carId, startDate, endDate) {
  const car = await cars.getCarById(carId);
  if (!car) throw new Error('Car not found');
  const nights = daysBetween(startDate, endDate);
  const total = Number(car.daily_rate) * nights;
  return { nights, dailyRate: Number(car.daily_rate), total: Number(total.toFixed(2)) };
}

async function createReservation({ userId, carId, startDate, endDate, pickupLocationId, dropoffLocationId, notes }) {
  const available = await cars.isCarAvailable(carId, startDate, endDate);
  if (!available) throw new Error('Car not available');
  const price = await computePrice(carId, startDate, endDate);
  const id = uuidv4();
  await query(
    `INSERT INTO reservations (id, user_id, car_id, start_date, end_date, pickup_location_id, dropoff_location_id, status, total_amount, notes)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, userId, carId, startDate, endDate, pickupLocationId || null, dropoffLocationId || null, 'pending', price.total, notes || null]
  );
  return getReservationById(id);
}

async function getReservationById(id) {
  const rows = await query('SELECT * FROM reservations WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function listReservations({ userId, mine, status, startDate, endDate }) {
  const conditions = [];
  const params = [];
  if (mine && userId) {
    conditions.push('user_id = ?');
    params.push(userId);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (startDate) {
    conditions.push('end_date > ?');
    params.push(startDate);
  }
  if (endDate) {
    conditions.push('start_date < ?');
    params.push(endDate);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`SELECT * FROM reservations ${where} ORDER BY created_at DESC LIMIT 500`, params);
}

const TRANSITIONS = {
  pending: ['confirmed', 'cancelled', 'no_show'],
  confirmed: ['picked_up', 'cancelled', 'no_show'],
  picked_up: ['returned'],
};

async function changeStatus(id, nextStatus) {
  if (!ALLOWED_STATUS.includes(nextStatus)) throw new Error('Invalid status');
  const res = await getReservationById(id);
  if (!res) throw new Error('Not found');
  const allowed = TRANSITIONS[res.status] || [];
  if (!allowed.includes(nextStatus)) throw new Error('Transition not allowed');
  await query('UPDATE reservations SET status = ? WHERE id = ?', [nextStatus, id]);
  return getReservationById(id);
}

module.exports = {
  createReservation,
  getReservationById,
  listReservations,
  changeStatus,
  computePrice,
};
