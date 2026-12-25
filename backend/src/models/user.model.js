import { Schema } from 'mongoose'
import { entity, entities } from './serialize.js'
export const userSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, maxLength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['student', 'vendor', 'admin'],
      default: 'student',
      required: true,
    },
    phone: { type: String, default: '' },
    is_active: { type: Boolean, default: true },
  },
  { versionKey: false, id: false, collection: 'users' },
)

export function createUserModel(connection) {
  const Model = connection.model('User', userSchema)
  return {
    Model,
    async findByEmail(email) {
      return entity(await Model.findOne({ email }).select('+password').lean())
    },
    async findById(id) {
      return entity(await Model.findById(id).lean())
    },
    async findAuthById(id) {
      return entity(
        await Model.findOne({ _id: id, is_active: true })
          .select('+password')
          .lean(),
      )
    },
    async findVendor() {
      return entity(await Model.findOne({ role: 'vendor' }).lean())
    },
    async findAdmin() {
      return entity(await Model.findOne({ role: 'admin' }).lean())
    },
    async create({ id, name, email, passwordHash, role, phone = '' }) {
      return entity(
        await Model.create({
          _id: id,
          name,
          email,
          password: passwordHash,
          role,
          phone,
        }),
      )
    },
    async list() {
      const rows = entities(await Model.find().sort({ name: 1 }).lean())
      const rank = { admin: 0, vendor: 1, student: 2 }
      return rows.sort((a, b) => rank[a.role] - rank[b.role])
    },
    async customerNames(ids) {
      return new Map(
        (
          await Model.find({ _id: { $in: ids } })
            .select('name')
            .lean()
        ).map((x) => [String(x._id), x.name]),
      )
    },
    async updateProfile(id, name, phone) {
      return entity(
        await Model.findByIdAndUpdate(
          id,
          { name, phone },
          { new: true, runValidators: true },
        ).lean(),
      )
    },
    async updatePassword(id, passwordHash) {
      await Model.updateOne({ _id: id }, { $set: { password: passwordHash } })
    },
    async updateAccount(id, { role, isActive }) {
      return entity(
        await Model.findByIdAndUpdate(
          id,
          { role, is_active: isActive },
          { new: true, runValidators: true },
        ).lean(),
      )
    },
  }
}
export function publicUser({
  id,
  name,
  email,
  role,
  phone = '',
  is_active = true,
}) {
  return { id, name, email, role, phone, isActive: !!is_active }
}
