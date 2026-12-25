import { Schema } from 'mongoose'
export const sessionSchema = new Schema(
  {
    _id: { type: String, required: true }, // hashed opaque cookie token
    user_id: { type: String, ref: 'User', required: true, index: true },
    expires: { type: Date, required: true },
  },
  { versionKey: false, id: false, collection: 'sessions' },
)

sessionSchema.index({ expires: 1 }, { expireAfterSeconds: 0 })

export function createSessionModel(connection, users) {
  const Model = connection.model('Session', sessionSchema)
  return {
    Model,
    async removeExpired(at) {
      await Model.deleteMany({ expires: { $lte: new Date(at) } })
    },
    async remove(tokenHash) {
      await Model.deleteOne({ _id: tokenHash })
    },
    async removeForUser(userId) {
      await Model.deleteMany({ user_id: userId })
    },
    async removeOtherSessions(userId, currentHash) {
      await Model.deleteMany({ user_id: userId, _id: { $ne: currentHash } })
    },
    async create({ tokenHash, userId, expires }) {
      await Model.create({
        _id: tokenHash,
        user_id: userId,
        expires: new Date(expires),
      })
    },
    async findUser(tokenHash, at) {
      const session = await Model.findOne({
        _id: tokenHash,
        expires: { $gt: new Date(at) },
      }).lean()
      return session ? await users.findAuthById(session.user_id) : null
    },
  }
}
