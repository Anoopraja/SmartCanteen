import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { menuSeed } from './seed.js'
import { createUserModel } from '../models/user.model.js'
import { createSessionModel } from '../models/session.model.js'
import { createMenuModel } from '../models/menu.model.js'
import { createOrderModel } from '../models/order.model.js'
import { createPrintModel } from '../models/print.model.js'
import { hashPassword } from '../utils/security.js'

export async function openDatabase(config) {
  // One connection per application/test instance. No TLS bypass or credentials in logs.
  const db = mongoose.createConnection(config.mongoUri, {
    dbName: config.mongoDbName,
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  })
  try {
    await db.asPromise()
    const users = createUserModel(db)
    const models = {
      users,
      sessions: createSessionModel(db, users),
      menu: createMenuModel(db),
      orders: createOrderModel(db, users),
      prints: createPrintModel(db, users),
    }
    await Promise.all([
      models.users.Model.init(),
      models.sessions.Model.init(),
      models.menu.Model.init(),
      models.orders.Model.init(),
      models.prints.Model.init(),
      models.prints.Rate.init(),
    ])
    if (!(await users.findVendor()))
      await users.create({
        id: randomUUID(),
        name: 'Canteen Manager',
        email: config.vendorEmail.trim().toLowerCase(),
        passwordHash: hashPassword(config.vendorPassword),
        role: 'vendor',
      })
    if (!(await users.findAdmin()))
      await users.create({
        id: randomUUID(),
        name: 'SmartCanteen Admin',
        email: config.adminEmail.trim().toLowerCase(),
        passwordHash: hashPassword(config.adminPassword),
        role: 'admin',
      })
    if (!(await models.menu.count()))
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
    await models.prints.initRates()
    return { db, models }
  } catch (error) {
    await db.close().catch(() => {})
    throw new Error(
      'MongoDB connection or initialization failed. Check your MONGODB_URI, credentials and network access.',
      { cause: error },
    )
  }
}
