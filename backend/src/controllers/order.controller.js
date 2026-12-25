import { randomUUID, randomInt } from 'node:crypto'
import { clean, now, fail } from '../utils/http.js'
import { publicOrder } from '../models/order.model.js'

const nextStatus = {
  placed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['collected'],
  collected: [],
  cancelled: [],
}

export function createOrderController({ orders, menu }) {
  const placing = new Set()
  return {
    async listStudent(req, res) {
      res.json({
        orders: (await orders.listForStudent(req.user.id)).map((order) =>
          publicOrder(order),
        ),
      })
    },
    async place(req, res) {
      const incoming = req.body?.items
      if (!Array.isArray(incoming) || !incoming.length || incoming.length > 30)
        throw fail(400, 'Select at least one menu item.')
      const quantities = new Map()
      for (const item of incoming) {
        if (
          !item ||
          typeof item.id !== 'string' ||
          !Number.isInteger(item.qty) ||
          item.qty < 1 ||
          item.qty > 10
        )
          throw fail(400, 'Invalid quantity.')
        quantities.set(item.id, (quantities.get(item.id) || 0) + item.qty)
      }
      if (
        [...quantities.values()].some((q) => q > 10) ||
        [...quantities.values()].reduce((a, b) => a + b, 0) > 30
      )
        throw fail(400, 'Order limit exceeded.')
      if (placing.has(req.user.id))
        throw fail(429, 'An order is already being placed.')
      placing.add(req.user.id)
      try {
        if ((await orders.countActive(req.user.id)) >= 3)
          throw fail(409, 'Collect or cancel an active order first.')

        const items = []
        let total = 0
        let eta = 0
        for (const [id, qty] of quantities) {
          const item = await menu.findById(id)
          if (!item || !item.available)
            throw fail(409, 'An item is no longer available. Refresh the menu.')
          total += item.price * qty
          eta = Math.max(eta, item.minutes)
          items.push({
            id,
            name: item.name,
            price: item.price,
            qty,
            emoji: item.emoji,
          })
        }
        const order = {
          id: randomUUID(),
          user_id: req.user.id,
          status: 'placed',
          items,
          total,
          code: String(randomInt(1000, 10000)),
          created: now(),
          updated: now(),
          eta: Math.min(60, eta + 3),
          note: clean(req.body?.note, 200),
        }
        await orders.create(order)
        res.status(201).json({ order: publicOrder(order) })
      } finally {
        placing.delete(req.user.id)
      }
    },
    async cancel(req, res) {
      const order = await orders.findOwned(req.params.id, req.user.id)
      if (!order) throw fail(404, 'Order not found.')
      if (order.status !== 'placed')
        throw fail(409, 'Only unaccepted orders can be cancelled.')
      if (!(await orders.setStatus(order.id, 'cancelled', now(), order.status)))
        throw fail(409, 'Order status changed. Refresh.')
      res.json({ ok: true })
    },
    async listVendor(req, res) {
      res.json({
        orders: (await orders.listForVendor()).map((order) =>
          publicOrder(order, true),
        ),
      })
    },
    async updateStatus(req, res) {
      const order = await orders.findById(req.params.id)
      if (!order) throw fail(404, 'Order not found.')
      const status = req.body?.status
      if (!nextStatus[order.status].includes(status))
        throw fail(409, 'That status change is not allowed.')
      if (status === 'collected' && String(req.body?.code || '') !== order.code)
        throw fail(400, 'Incorrect pickup code.')
      if (!(await orders.setStatus(order.id, status, now(), order.status)))
        throw fail(409, 'Order status changed. Refresh.')
      res.json({ ok: true })
    },
  }
}
