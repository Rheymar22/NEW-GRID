const { z } = require('../utils/validate');
const payments = require('../services/payments');

const createSchema = z.object({
  reservationId: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(['card','cash','bank','test']).default('test'),
  transactionRef: z.string().optional(),
});

async function create(req, res) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid data', details: parsed.error.flatten() });
  const p = await payments.createPayment(parsed.data);
  return res.status(201).json(p);
}

async function list(req, res) {
  const { reservationId } = req.query;
  const items = await payments.listPayments({ reservationId });
  return res.json(items);
}

module.exports = { create, list };
