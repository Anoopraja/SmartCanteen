import { Schema } from 'mongoose'
import { entity, entities } from './serialize.js'
export const printSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, ref: 'User', required: true, index: true },
    filename: { type: String, required: true },
    public_id: { type: String, required: true, unique: true },
    format: { type: String, enum: ['pdf', 'jpg', 'png'], required: true },
    bytes: { type: Number, required: true },
    pages: { type: Number, required: true, min: 1, max: 100 },
    copies: { type: Number, min: 1, max: 20, required: true },
    colour: { type: String, enum: ['bw', 'colour'], required: true },
    paper: { type: String, enum: ['A4', 'A3'], required: true },
    unit_price: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true, min: 1 },
    note: { type: String, default: '' },
    status: {
      type: String,
      enum: ['submitted', 'printing', 'ready', 'collected', 'cancelled'],
      required: true,
      index: true,
    },
    pickup_code: { type: String, required: true },
    created: { type: String, required: true, index: true },
    updated: { type: String, required: true },
    cleanup: {
      type: String,
      enum: ['retained', 'pending', 'deleted'],
      default: 'retained',
      required: true,
    },
  },
  { versionKey: false, id: false, collection: 'print_jobs' },
)
printSchema.index({ user_id: 1, created: -1 })
const rateSchema = new Schema(
  {
    bw: { type: Number, min: 1, max: 1000, required: true },
    colour: { type: Number, min: 1, max: 1000, required: true },
  },
  { _id: false, id: false },
)
export const printRateSchema = new Schema(
  {
    _id: { type: String, required: true },
    A4: { type: rateSchema, required: true },
    A3: { type: rateSchema, required: true },
  },
  { versionKey: false, id: false, collection: 'print_rates' },
)
const defaults = { A4: { bw: 2, colour: 5 }, A3: { bw: 4, colour: 10 } }
export function createPrintModel(connection, users) {
  const Model = connection.model('PrintJob', printSchema),
    Rate = connection.model('PrintRate', printRateSchema)
  return {
    Model,
    Rate,
    async initRates() {
      await Rate.updateOne(
        { _id: 'default' },
        { $setOnInsert: defaults },
        { upsert: true },
      )
    },
    async rates() {
      const r = await Rate.findById('default').lean()
      return r ? { A4: r.A4, A3: r.A3 } : defaults
    },
    async updateRates(rates) {
      await Rate.updateOne(
        { _id: 'default' },
        { $set: { A4: rates.A4, A3: rates.A3 } },
        { upsert: true, runValidators: true },
      )
      return this.rates()
    },
    async findById(id) {
      return entity(await Model.findById(id).lean())
    },
    async listForStudent(userId) {
      return entities(
        await Model.find({ user_id: userId })
          .sort({ created: -1 })
          .limit(100)
          .lean(),
      )
    },
    async listQueue() {
      const jobs = entities(
        await Model.find().sort({ created: -1 }).limit(500).lean(),
      )
      const names = await users.customerNames([
        ...new Set(jobs.map((j) => j.user_id)),
      ])
      return jobs.map((j) => ({
        ...j,
        customer: names.get(j.user_id) || 'Unknown account',
      }))
    },
    async countActive(userId) {
      return Model.countDocuments({
        user_id: userId,
        status: { $in: ['submitted', 'printing', 'ready'] },
      })
    },
    async countRecent(userId, since) {
      return Model.countDocuments({ user_id: userId, created: { $gte: since } })
    },
    async create({ id, ...fields }) {
      return entity(await Model.create({ _id: id, ...fields }))
    },
    async transition(id, from, to, updated) {
      return (
        (
          await Model.updateOne(
            { _id: id, status: from },
            { $set: { status: to, updated } },
            { runValidators: true },
          )
        ).modifiedCount === 1
      )
    },
    async setCleanup(id, cleanup) {
      await Model.updateOne(
        { _id: id },
        { $set: { cleanup } },
        { runValidators: true },
      )
    },
  }
}
export function publicPrint(job, staff = false) {
  return {
    id: job.id,
    filename: job.filename,
    format: job.format,
    bytes: job.bytes,
    pages: job.pages,
    copies: job.copies,
    colour: job.colour,
    paper: job.paper,
    unitPrice: job.unit_price,
    total: job.total,
    note: job.note,
    status: job.status,
    created: job.created,
    updated: job.updated,
    cleanup: job.cleanup,
    canDownload:
      !['cancelled', 'collected'].includes(job.status) &&
      job.cleanup === 'retained',
    ...(staff
      ? { customer: job.customer }
      : job.status === 'ready'
        ? { pickupCode: job.pickup_code }
        : {}),
  }
}
