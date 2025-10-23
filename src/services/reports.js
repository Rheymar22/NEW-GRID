const { query } = require('../db');

async function revenueByDay({ startDate, endDate }) {
  return query(
    `SELECT DATE(created_at) as day, SUM(amount) as revenue, COUNT(*) as payments
     FROM payments
     WHERE status = 'paid' AND created_at BETWEEN ? AND ?
     GROUP BY DATE(created_at)
     ORDER BY day ASC`,
    [startDate, endDate]
  );
}

async function reservationsByStatus() {
  return query(
    `SELECT status, COUNT(*) as count
     FROM reservations
     GROUP BY status`
  );
}

async function fleetUtilization({ startDate, endDate }) {
  // Approximates utilization by counting reserved days per car within period
  return query(
    `SELECT c.id as car_id, c.make, c.model, c.year,
            SUM(GREATEST(0, DATEDIFF(LEAST(r.end_date, ?), GREATEST(r.start_date, ?)))) as reserved_days
     FROM cars c
     LEFT JOIN reservations r ON r.car_id = c.id AND r.status IN ('pending','confirmed','picked_up')
       AND r.start_date < ? AND r.end_date > ?
     GROUP BY c.id
     ORDER BY reserved_days DESC`,
    [endDate, startDate, endDate, startDate]
  );
}

module.exports = { revenueByDay, reservationsByStatus, fleetUtilization };
