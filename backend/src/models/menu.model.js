import { Schema } from 'mongoose'
import { entity, entities } from './serialize.js'
export const menuSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, maxLength: 60 },
    category: {
      type: String,
      enum: ['Meals', 'Snacks', 'Drinks'],
      required: true,
    },
    description: { type: String, default: '' },
    price: { type: Number, min: 1, max: 10000, required: true },
    emoji: { type: String, default: '🍴' },
    color: { type: String, default: '#e5dbc3' },
    minutes: { type: Number, min: 1, max: 60, required: true },
    available: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false, id: false, collection: 'menu' },
)

export function createMenuModel(connection) {
  const Model = connection.model('MenuItem', menuSchema)
  return {
    Model,
    async list() {
      return entities(await Model.find().sort({ createdAt: 1, _id: 1 }).lean())
    },
    async count() {
      return Model.countDocuments()
    },
    async findById(id) {
      return entity(await Model.findById(id).lean())
    },
    async setAvailable(id, available) {
      await Model.updateOne({ _id: id }, { $set: { available } })
    },
    async update(id, fields) {
      await Model.updateOne(
        { _id: id },
        { $set: fields },
        { runValidators: true },
      )
    },
    async create({ id, ...fields }) {
      return entity(await Model.create({ _id: id, ...fields }))
    },
  }
}
