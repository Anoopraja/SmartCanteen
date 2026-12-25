const { chromium } = require('playwright')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const assert = require('node:assert/strict')
;(async () => {
  const { createTestDatabase } = await import('./test-db.js')
  const { PDFDocument } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  pdf.addPage()
  pdf.addPage()
  const bytes = Buffer.from(await pdf.save())
  const assets = new Map()
  const fixture = await createTestDatabase()
  const runtime = await fixture.open({
    printStorage: {
      enabled: true,
      reason: '',
      async upload(buffer, publicId, format) {
        assets.set(publicId, buffer)
        return { publicId, format, bytes: buffer.length, pages: 2 }
      },
      async download(job) {
        return assets.get(job.public_id)
      },
      async remove(id) {
        assets.delete(id)
      },
    },
  })
  const { app } = runtime
  const server = await new Promise((r) => {
    const s = app.listen(0, '127.0.0.1', () => r(s))
  })
  const base = 'http://127.0.0.1:' + server.address().port
  process.env.ALLOWED_ORIGINS = base
  let browser
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox'],
      ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
    })
    const student = await browser.newPage({
        viewport: { width: 390, height: 844 },
      }),
      vendor = await browser.newPage({
        viewport: { width: 1366, height: 900 },
      }),
      admin = await browser.newPage({ viewport: { width: 1366, height: 900 } })
    const errors = []
    for (const p of [student, vendor, admin])
      p.on('pageerror', (e) => errors.push(e.message))
    async function login(page, email, password) {
      await page.goto(base)
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.getByLabel('Email address').fill(email)
      await page.getByLabel('Password', { exact: true }).fill(password)
      await page
        .getByRole('dialog')
        .locator('form')
        .getByRole('button', { name: 'Sign in' })
        .click()
    }
    await student.goto(base)
    await student.getByRole('button', { name: 'Sign in', exact: true }).click()
    await student.getByRole('button', { name: 'Student sign up' }).click()
    await student.getByLabel('Full name').fill('Print Demo')
    await student.getByLabel('Email address').fill('print@browser.test')
    await student
      .getByLabel('Password', { exact: true })
      .fill('PrintTestPassword123!')
    await student.getByRole('button', { name: 'Create account' }).click()
    await student.getByRole('button', { name: 'My profile' }).waitFor()
    await student.getByRole('button', { name: 'Print service' }).click()
    await student.getByRole('heading', { name: 'Print options' }).waitFor()
    await student
      .getByLabel('Choose document')
      .setInputFiles({
        name: 'two-pages.pdf',
        mimeType: 'application/pdf',
        buffer: bytes,
      })
    await student.getByText('2 pages detected locally').waitFor()
    await student.getByLabel('Copies', { exact: true }).fill('3')
    const bw = student.getByRole('button', { name: /Black & white/ }),
      colour = student.getByRole('button', { name: /Colour/ })
    assert.match(await bw.innerText(), /₹12/)
    assert.match(await colour.innerText(), /₹30/)
    await colour.click()
    await student.getByRole('button', { name: 'Submit print request' }).click()
    await student.getByText('Request submitted', { exact: true }).waitFor()
    assert.equal(
      await student.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
    await login(vendor, 'vendor@smartcanteen.test', 'CanteenDemo123!')
    await vendor.getByRole('button', { name: 'Print queue' }).click()
    await vendor.getByText('two-pages.pdf', { exact: true }).waitFor()
    await vendor.getByRole('button', { name: 'Accept & print' }).click()
    await vendor.getByRole('button', { name: 'Mark ready' }).click()
    await student.getByText('Prints are ready!').waitFor({ timeout: 20000 })
    const code = await student.locator('.pickup b').textContent()
    await vendor.getByRole('button', { name: 'Confirm pickup' }).click()
    await vendor.getByLabel('Pickup code').fill(code)
    await vendor.getByRole('button', { name: 'Confirm collected' }).click()
    await student
      .getByText('Collected', { exact: true })
      .waitFor({ timeout: 20000 })
    assert.equal(assets.size, 0)
    await login(admin, 'admin@smartcanteen.test', 'AdminDemo123!')
    await admin.getByRole('button', { name: 'Print queue' }).click()
    await admin.getByRole('button', { name: 'Edit rates' }).click()
    await admin.getByLabel('A4 B&W (₹)').fill('3')
    await admin.getByRole('button', { name: 'Save rates' }).click()
    await admin.getByText(/A4: B&W ₹3/).waitFor()
    assert.deepEqual(errors, [])
    console.log(
      'Print browser passed: two-page PDF, copies, B&W ₹12 vs Colour ₹30, order, staff print/ready/pickup, cleanup, admin rate edit, mobile layout.',
    )
  } finally {
    if (browser) await browser.close()
    await new Promise((r) => server.close(r))
    await fixture.close(runtime, true)
    await fixture.destroy()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
