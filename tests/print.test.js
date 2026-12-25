import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument } from 'pdf-lib'
import { createTestDatabase } from './test-db.js'

function client(base) {
  let cookie = ''
  return async (path, method = 'GET', body) => {
    const multipart = body instanceof FormData
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(method !== 'GET' && !multipart
          ? { 'content-type': 'application/json' }
          : {}),
      },
      ...(method === 'GET'
        ? {}
        : { body: multipart ? body : JSON.stringify(body ?? {}) }),
    })
    const c = response.headers.get('set-cookie')
    if (c) cookie = c.split(';')[0]
    const type = response.headers.get('content-type') || ''
    return {
      status: response.status,
      body: type.includes('application/json')
        ? await response.json()
        : Buffer.from(await response.arrayBuffer()),
    }
  }
}
async function run(options, callback) {
  const fixture = await createTestDatabase()
  const runtime = await fixture.open(options)
  const server = await new Promise((resolve) => {
    const s = runtime.app.listen(0, '127.0.0.1', () => resolve(s))
  })
  try {
    await callback('http://127.0.0.1:' + server.address().port + '/api')
  } finally {
    await new Promise((resolve) => server.close(resolve))
    await fixture.close(runtime, true)
    await fixture.destroy()
  }
}
function form(
  bytes,
  {
    colour = 'bw',
    copies = 2,
    paper = 'A4',
    expectedTotal = 8,
    type = 'application/pdf',
    filename = 'sample.pdf',
  } = {},
) {
  const data = new FormData()
  data.append('file', new Blob([bytes], { type }), filename)
  data.append('copies', String(copies))
  data.append('colour', colour)
  data.append('paper', paper)
  data.append('note', 'Test print')
  data.append('expectedTotal', String(expectedTotal))
  return data
}
test('print workflow: private adapter, authoritative page count and price, permissions, rate updates and cleanup', async () => {
  const assets = new Map()
  let removed = 0,
    simulateDeleteFailure = false
  const storage = {
    enabled: true,
    reason: '',
    async upload(bytes, publicId, format) {
      assets.set(publicId, bytes)
      return { publicId, format, bytes: bytes.length, pages: 2 }
    },
    async download(job) {
      return assets.get(job.public_id)
    },
    async remove(id) {
      if (simulateDeleteFailure) throw Error('temporary failure')
      assets.delete(id)
      removed++
    },
  }
  const pdf = await PDFDocument.create()
  pdf.addPage()
  pdf.addPage()
  const bytes = await pdf.save()
  await run({ printStorage: storage }, async (base) => {
    const student = client(base),
      other = client(base),
      vendor = client(base),
      admin = client(base)
    await student('/auth/register', 'POST', {
      name: 'Print student',
      email: 'print@college.test',
      password: 'TestPassword123!',
    })
    await other('/auth/register', 'POST', {
      name: 'Other student',
      email: 'other@college.test',
      password: 'TestPassword123!',
    })
    await vendor('/auth/login', 'POST', {
      email: 'vendor@smartcanteen.test',
      password: 'CanteenDemo123!',
    })
    await admin('/auth/login', 'POST', {
      email: 'admin@smartcanteen.test',
      password: 'AdminDemo123!',
    })
    const c = (await student('/prints/config')).body
    assert.equal(c.enabled, true)
    assert.equal(c.rates.A4.bw, 2)
    assert.equal(c.rates.A4.colour, 5)
    assert.equal((await student('/prints/queue')).status, 403)
    assert.equal((await vendor('/prints', 'POST', form(bytes))).status, 403)
    assert.equal(
      (await vendor('/prints/rates', 'PATCH', { rates: c.rates })).status,
      403,
    )
    assert.equal(
      (await student('/prints', 'POST', form(bytes, { expectedTotal: 1 })))
        .status,
      409,
    )
    assert.equal(assets.size, 0)
    assert.equal(
      (await student('/prints', 'POST', form(Buffer.from('not a PDF')))).status,
      400,
    )
    const created = await student(
      '/prints',
      'POST',
      form(bytes, { colour: 'colour', expectedTotal: 20 }),
    )
    assert.equal(created.status, 201)
    const job = created.body.job
    assert.equal(job.pages, 2)
    assert.equal(job.copies, 2)
    assert.equal(job.unitPrice, 5)
    assert.equal(job.total, 20)
    assert.equal(job.public_id, undefined)
    assert.equal(job.pickupCode, undefined)
    assert.equal((await other('/prints/' + job.id + '/file')).status, 404)
    assert.equal(
      (await other('/prints/' + job.id + '/cancel', 'POST')).status,
      404,
    )
    assert.equal(
      (
        await student('/prints/' + job.id + '/status', 'PATCH', {
          status: 'printing',
        })
      ).status,
      403,
    )
    const download = await vendor('/prints/' + job.id + '/file')
    assert.equal(download.status, 200)
    assert.deepEqual(download.body, Buffer.from(bytes))
    assert.equal(
      (
        await admin('/prints/rates', 'PATCH', {
          rates: { A4: { bw: 3, colour: 6 }, A3: { bw: 5, colour: 11 } },
        })
      ).status,
      200,
    )
    assert.equal((await student('/prints')).body.jobs[0].total, 20)
    assert.equal(
      (
        await vendor('/prints/' + job.id + '/status', 'PATCH', {
          status: 'ready',
        })
      ).status,
      409,
    )
    assert.equal(
      (
        await vendor('/prints/' + job.id + '/status', 'PATCH', {
          status: 'printing',
        })
      ).status,
      200,
    )
    assert.equal(
      (
        await vendor('/prints/' + job.id + '/status', 'PATCH', {
          status: 'ready',
        })
      ).status,
      200,
    )
    const code = (await student('/prints')).body.jobs[0].pickupCode
    assert.match(code, /^[0-9]{4}$/)
    assert.equal(
      (
        await vendor('/prints/' + job.id + '/status', 'PATCH', {
          status: 'collected',
          code: '0000',
        })
      ).status,
      400,
    )
    simulateDeleteFailure = true
    assert.equal(
      (
        await vendor('/prints/' + job.id + '/status', 'PATCH', {
          status: 'collected',
          code,
        })
      ).body.job.cleanup,
      'pending',
    )
    assert.equal((await student('/prints/' + job.id + '/file')).status, 410)
    simulateDeleteFailure = false
    assert.equal(
      (await admin('/prints/' + job.id + '/cleanup', 'POST')).body.job.cleanup,
      'deleted',
    )
    assert.equal(assets.size, 0)
    const second = (
      await student('/prints', 'POST', form(bytes, { expectedTotal: 12 }))
    ).body.job
    assert.equal(
      (await student('/prints/' + second.id + '/cancel', 'POST')).body.job
        .cleanup,
      'deleted',
    )
    assert.equal(assets.size, 0)
    assert.ok(removed >= 2)
  })
})
test('unconfigured demo refuses uploads before file storage', async () => {
  await run({ demoMode: true }, async (base) => {
    const student = client(base)
    assert.equal(
      (
        await student('/auth/register', 'POST', {
          name: 'Print demo',
          email: 'print@college.test',
          password: 'TestPassword123!',
        })
      ).status,
      200,
    )
    assert.equal((await student('/prints/config')).body.enabled, false)
    assert.equal(
      (await student('/prints', 'POST', form(Buffer.from('%PDF-')))).status,
      503,
    )
  })
})
