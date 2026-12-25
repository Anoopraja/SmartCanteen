import { test } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { userSchema, publicUser } from '../backend/src/models/user.model.js'
import {
  printSchema,
  printRateSchema,
} from '../backend/src/models/print.model.js'
import { menuSchema } from '../backend/src/models/menu.model.js'
import { orderSchema } from '../backend/src/models/order.model.js'
import { sessionSchema } from '../backend/src/models/session.model.js'

test('Mongoose schemas validate roles, pricing, print options and session expiry types', async () => {
  const conn = mongoose.createConnection()
  try {
    const User = conn.model('SchemaUser', userSchema)
    const Print = conn.model('SchemaPrint', printSchema)
    const Menu = conn.model('SchemaMenu', menuSchema)
    const Order = conn.model('SchemaOrder', orderSchema)
    const Session = conn.model('SchemaSession', sessionSchema)
    const Rates = conn.model('SchemaRates', printRateSchema)
    await new User({
      _id: 'u',
      name: 'Student',
      email: 'u@test.invalid',
      password: 'hash',
      role: 'student',
    }).validate()
    await assert.rejects(
      new User({
        _id: 'u',
        name: 'Student',
        email: 'u@test.invalid',
        password: 'hash',
        role: 'root',
      }).validate(),
    )
    const user = publicUser({
      id: 'u',
      name: 'Student',
      email: 'u@test.invalid',
      role: 'student',
      password: 'hash',
    })
    assert.ok(!('password' in user))
    await assert.rejects(
      new Rates({
        _id: 'default',
        A4: { bw: 0, colour: 5 },
        A3: { bw: 4, colour: 10 },
      }).validate(),
    )
    await assert.rejects(
      new Menu({
        _id: 'm',
        name: 'Bad',
        category: 'Meals',
        price: -1,
        minutes: 5,
      }).validate(),
    )
    await new Session({
      _id: 't',
      user_id: 'u',
      expires: new Date(),
    }).validate()
    await assert.rejects(
      new Order({ _id: 'o', user_id: 'u', status: 'bad' }).validate(),
    )
    await assert.rejects(
      new Print({ _id: 'p', user_id: 'u', copies: 21 }).validate(),
    )
  } finally {
    await conn.close()
  }
})
