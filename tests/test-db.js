import { randomUUID } from 'node:crypto'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { makeApp } from '../backend/server.js'
import { composeApp } from '../backend/src/app.js'
import { getConfig } from '../backend/src/config/config.js'
import { hashPassword } from '../backend/src/utils/security.js'
import { menuSeed } from '../backend/src/database/seed.js'

const cp = (value) => (value === undefined ? undefined : structuredClone(value))
function createMockModels() {
  const u = new Map(),
    s = new Map(),
    m = new Map(),
    o = new Map(),
    p = new Map()
  let rates = { A4: { bw: 2, colour: 5 }, A3: { bw: 4, colour: 10 } }
  const users = {
    async findByEmail(email) {
      return cp([...u.values()].find((x) => x.email === email))
    },
    async findById(id) {
      return cp(u.get(id))
    },
    async create({ id, name, email, passwordHash, role, phone = '' }) {
      const user = {
        id,
        name,
        email,
        password: passwordHash,
        role,
        phone,
        is_active: true,
      }
      u.set(id, user)
      return cp(user)
    },
    async list() {
      return [...u.values()].map(cp)
    },
    async updateProfile(id, name, phone) {
      Object.assign(u.get(id), { name, phone })
      return cp(u.get(id))
    },
    async updatePassword(id, password) {
      u.get(id).password = password
    },
    async updateAccount(id, { role, isActive }) {
      Object.assign(u.get(id), { role, is_active: isActive })
      return cp(u.get(id))
    },
  }
  const sessions = {
    async removeExpired(at) {
      for (const [id, v] of s) if (v.expires <= at) s.delete(id)
    },
    async remove(id) {
      s.delete(id)
    },
    async create({ tokenHash, ...data }) {
      s.set(tokenHash, data)
    },
    async findUser(id, at) {
      const v = s.get(id),
        user = v && u.get(v.userId)
      return v && v.expires > at && user?.is_active ? cp(user) : null
    },
    async removeForUser(id) {
      for (const [key, v] of s) if (v.userId === id) s.delete(key)
    },
    async removeOtherSessions(id, hash) {
      for (const [key, v] of s)
        if (v.userId === id && key !== hash) s.delete(key)
    },
  }
  const menu = {
    async list() {
      return [...m.values()].map(cp)
    },
    async findById(id) {
      return cp(m.get(id))
    },
    async create(x) {
      m.set(x.id, { available: true, ...x })
    },
    async update(id, fields) {
      Object.assign(m.get(id), fields)
    },
    async setAvailable(id, available) {
      m.get(id).available = available
    },
  }
  const sorted = (map) =>
    [...map.values()].sort((a, b) => b.created.localeCompare(a.created)).map(cp)
  const orders = {
    async listForStudent(id) {
      return sorted(o).filter((x) => x.user_id === id)
    },
    async listForVendor() {
      return sorted(o).map((x) => ({ ...x, customer: u.get(x.user_id)?.name }))
    },
    async countActive(id) {
      return [...o.values()].filter(
        (x) =>
          x.user_id === id &&
          ['placed', 'preparing', 'ready'].includes(x.status),
      ).length
    },
    async create(x) {
      o.set(x.id, cp(x))
      return cp(x)
    },
    async findOwned(id, userId) {
      const x = o.get(id)
      return x?.user_id === userId ? cp(x) : null
    },
    async findById(id) {
      return cp(o.get(id))
    },
    async setStatus(id, status, updated, expected) {
      const x = o.get(id)
      if (x?.status !== expected) return false
      Object.assign(x, { status, updated })
      return true
    },
  }
  const prints = {
    async rates() {
      return cp(rates)
    },
    async updateRates(next) {
      rates = cp(next)
      return cp(rates)
    },
    async findById(id) {
      return cp(p.get(id))
    },
    async listForStudent(id) {
      return sorted(p).filter((x) => x.user_id === id)
    },
    async listQueue() {
      return sorted(p).map((x) => ({ ...x, customer: u.get(x.user_id)?.name }))
    },
    async countActive(id) {
      return [...p.values()].filter(
        (x) =>
          x.user_id === id &&
          ['submitted', 'printing', 'ready'].includes(x.status),
      ).length
    },
    async countRecent(id, since) {
      return [...p.values()].filter(
        (x) => x.user_id === id && x.created >= since,
      ).length
    },
    async create(x) {
      p.set(x.id, { cleanup: 'retained', ...cp(x) })
      return cp(p.get(x.id))
    },
    async transition(id, from, to, updated) {
      const x = p.get(id)
      if (x?.status !== from) return false
      Object.assign(x, { status: to, updated })
      return true
    },
    async setCleanup(id, cleanup) {
      p.get(id).cleanup = cleanup
    },
  }
  return { users, sessions, menu, orders, prints }
}

// Default tests explicitly use a disposable mock repository. Set RUN_REAL_MONGO=1
// to test a real mongod, or supply TEST_MONGODB_URI for a dedicated test server.
// Never use MONGODB_URI or the application's real database for tests.
export async function createTestDatabase() {
  if (process.env.RUN_REAL_MONGO === '1' || process.env.TEST_MONGODB_URI) {
    const mongo = process.env.TEST_MONGODB_URI
      ? null
      : await MongoMemoryServer.create({
          binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
        })
    const mongoUri = process.env.TEST_MONGODB_URI || mongo.getUri()
    const mongoDbName = 'sc_test_' + randomUUID().replaceAll('-', '')
    return {
      async open(options = {}) {
        return makeApp({ ...options, mongoUri, mongoDbName, production: false })
      },
      async close(runtime, drop = false) {
        if (drop && runtime.db.name === mongoDbName)
          await runtime.db.dropDatabase()
        await runtime.db.close()
      },
      async destroy() {
        if (mongo) await mongo.stop()
      },
    }
  }
  const models = createMockModels()
  await models.users.create({
    id: randomUUID(),
    name: 'Canteen Manager',
    email: 'vendor@smartcanteen.test',
    passwordHash: hashPassword('CanteenDemo123!'),
    role: 'vendor',
  })
  await models.users.create({
    id: randomUUID(),
    name: 'Admin',
    email: 'admin@smartcanteen.test',
    passwordHash: hashPassword('AdminDemo123!'),
    role: 'admin',
  })
  for (const [
    name,
    category,
    description,
    price,
    emoji,
    color,
    minutes,
  ] of menuSeed)
    await models.menu.create({
      id: randomUUID(),
      name,
      category,
      description,
      price,
      emoji,
      color,
      minutes,
    })
  return {
    async open(options = {}) {
      return {
        app: composeApp(models, getConfig({ ...options, production: false })),
      }
    },
    async close() {},
    async destroy() {},
  }
}
