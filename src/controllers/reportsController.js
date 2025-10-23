const { z } = require('../utils/validate');
const reports = require('../services/reports');

async function revenue(req, res) {
  const schema = z.object({ start_date: z.string(), end_date: z.string() });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid data', details: parsed.error.flatten() });
  const items = await reports.revenueByDay({ startDate: parsed.data.start_date, endDate: parsed.data.end_date });
  return res.json(items);
}

async function statusCounts(req, res) {
  const items = await reports.reservationsByStatus();
  return res.json(items);
}

async function utilization(req, res) {
  const schema = z.object({ start_date: z.string(), end_date: z.string() });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid data', details: parsed.error.flatten() });
  const items = await reports.fleetUtilization({ startDate: parsed.data.start_date, endDate: parsed.data.end_date });
  return res.json(items);
}

module.exports = { revenue, statusCounts, utilization };
