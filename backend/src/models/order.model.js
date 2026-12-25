import { Schema } from 'mongoose'
import { entity, entities } from './serialize.js'
const itemSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true },
    emoji: String,
  },
  { _id: false, id: false },
)
export const orderSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['placed', 'preparing', 'ready', 'collected', 'cancelled'],
      required: true,
      index: true,
    },
    items: { type: [itemSchema], required: true },
    total: { type: Number, required: true },
    code: { type: String, required: true },
    created: { type: String, required: true, index: true },
    updated: { type: String, required: true },
    eta: { type: Number, required: true },
    note: { type: String, default: '' },
  },
  { versionKey: false, id: false, collection: 'orders' },
)
orderSchema.index({ user_id: 1, created: -1 })

export function createOrderModel(connection, users) {
  const Model = connection.model('Order', orderSchema)
  return {
    Model,
    async listForStudent(userId) {
      return entities(
        await Model.find({ user_id: userId })
          .sort({ created: -1 })
          .limit(100)
          .lean(),
      )
    },
    async listForVendor() {
      const orders = entities(
        await Model.find().sort({ created: -1 }).limit(500).lean(),
      )
      const customerNames = await users.customerNames([
        ...new Set(orders.map((o) => o.user_id)),
      ])
      return orders.map((o) => ({
        ...o,
        customer: customerNames.get(o.user_id) || 'Unknown account',
      }))
    },
    async countActive(userId) {
      return Model.countDocuments({
        user_id: userId,
        status: { $in: ['placed', 'preparing', 'ready'] },
      })
    },
    async findById(id) {
      return entity(await Model.findById(id).lean())
    },
    async findOwned(id, userId) {
      return entity(await Model.findOne({ _id: id, user_id: userId }).lean())
    },
    async create({ id, ...fields }) {
      return entity(await Model.create({ _id: id, ...fields }))
    },
    async setStatus(id, status, updated, expected) {
      const result = await Model.updateOne(
        { _id: id, status: expected },
        { $set: { status, updated } },
        { runValidators: true },
      )
      return result.modifiedCount === 1
    },
  }
}
export function publicOrder(order, vendor = false) {
  return {
    id: order.id,
    status: order.status,
    items: order.items,
    total: order.total,
    created: order.created,
    updated: order.updated,
    eta: order.eta,
    note: order.note,
    customer: order.customer,
    ...(!vendor && order.status === 'ready' ? { pickupCode: order.code } : {}),
  }
}
