// Use stable UUID string IDs externally, while Mongoose stores them as _id.
export function entity(row) {
  if (!row) return null
  const object = typeof row.toObject === 'function' ? row.toObject() : row
  const { _id, __v, ...rest } = object
  return { id: String(_id), ...rest }
}
export const entities = (rows) => rows.map(entity)
