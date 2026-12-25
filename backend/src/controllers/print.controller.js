import { randomUUID, randomInt } from 'node:crypto'
import { PDFDocument } from 'pdf-lib'
import { clean, fail, now } from '../utils/http.js'
import { publicPrint } from '../models/print.model.js'
import { formatOf } from '../middleware/print-upload.middleware.js'

const mime = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg' }
const transition = {
  submitted: ['printing', 'cancelled'],
  printing: ['ready', 'cancelled'],
  ready: ['collected', 'cancelled'],
  collected: [],
  cancelled: [],
}
const final = new Set(['collected', 'cancelled'])

function filenameOf(input, format) {
  const base =
    String(input || 'document')
      .split(/[/\\]/)
      .pop()
      .replace(/[^A-Za-z0-9 ._-]/g, '_')
      .replace(/\.[^.]*$/, '')
      .trim()
      .slice(0, 90) || 'document'
  return base + '.' + format
}
export function createPrintController({ prints }, storage) {
  const uploading = new Set()
  async function owned(req) {
    const job = await prints.findById(req.params.id)
    if (!job || (req.user.role === 'student' && job.user_id !== req.user.id))
      throw fail(404, 'Print request not found.')
    return job
  }
  async function purge(job) {
    try {
      await storage.remove(job.public_id)
      await prints.setCleanup(job.id, 'deleted')
    } catch {
      await prints.setCleanup(job.id, 'pending')
    }
    return prints.findById(job.id)
  }
  async function finish(job, status) {
    if (!(await prints.transition(job.id, job.status, status, now())))
      throw fail(409, 'Print status changed. Refresh the queue.')
    return final.has(status)
      ? await purge(await prints.findById(job.id))
      : prints.findById(job.id)
  }
  return {
    async config(req, res) {
      res.json({
        enabled: storage.enabled,
        reason: storage.reason || '',
        maxBytes: 4 * 1024 * 1024,
        rates: await prints.rates(),
      })
    },
    async rates(req, res) {
      const rates = req.body?.rates
      if (
        !rates ||
        ['A4', 'A3'].some((p) =>
          ['bw', 'colour'].some(
            (k) =>
              !Number.isInteger(rates[p]?.[k]) ||
              rates[p][k] < 1 ||
              rates[p][k] > 1000,
          ),
        )
      )
        throw fail(400, 'Enter all four per-page rates (₹1–1000).')
      res.json({ rates: await prints.updateRates(rates) })
    },
    ensureEnabled(req, res, next) {
      if (!storage.enabled) return next(fail(503, storage.reason))
      next()
    },
    async list(req, res) {
      res.json({
        jobs: (await prints.listForStudent(req.user.id)).map((j) =>
          publicPrint(j),
        ),
      })
    },
    async queue(req, res) {
      res.json({
        jobs: (await prints.listQueue()).map((j) => publicPrint(j, true)),
      })
    },
    async create(req, res) {
      const buffer = req.file?.buffer
      if (!buffer?.length) throw fail(400, 'Choose a file first.')
      const format = formatOf(buffer)
      if (!format || req.file.mimetype !== mime[format])
        throw fail(400, 'Only valid PDF, JPG and PNG files are accepted.')
      const extension = String(req.file.originalname || '')
        .toLowerCase()
        .split('.')
        .pop()
      if (!(extension === format || (format === 'jpg' && extension === 'jpeg')))
        throw fail(400, 'File extension does not match its contents.')
      const copies = Number(req.body?.copies)
      const colour = req.body?.colour
      const paper = req.body?.paper
      const note = clean(req.body?.note, 200)
      if (
        !Number.isInteger(copies) ||
        copies < 1 ||
        copies > 20 ||
        !['bw', 'colour'].includes(colour) ||
        !['A4', 'A3'].includes(paper)
      )
        throw fail(400, 'Select copies (1–20), colour, and paper size.')
      if (uploading.has(req.user.id))
        throw fail(429, 'An upload is already in progress.')
      uploading.add(req.user.id)
      const id = randomUUID()
      const publicId = 'smartcanteen_prints/' + id
      let asset,
        attemptedUpload = false
      try {
        if (
          (await prints.countActive(req.user.id)) >= 3 ||
          (await prints.countRecent(
            req.user.id,
            new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          )) >= 8
        )
          throw fail(
            429,
            'Print request limit reached. Collect or cancel previous requests.',
          )
        let pages = 1
        if (format === 'pdf') {
          try {
            pages = (
              await PDFDocument.load(buffer, { updateMetadata: false })
            ).getPageCount()
          } catch {
            throw fail(400, 'Choose a readable, unlocked PDF.')
          }
        }
        if (!Number.isInteger(pages) || pages < 1 || pages > 100)
          throw fail(400, 'PDFs must have 1–100 pages.')
        const unitPrice = (await prints.rates())[paper][colour]
        const total = pages * copies * unitPrice
        if (Number(req.body?.expectedTotal) !== total)
          throw fail(
            409,
            'Print price changed or page count differs. Review the price before submitting.',
          )
        attemptedUpload = true
        asset = await storage.upload(buffer, publicId, format)
        if (asset.pages && asset.pages !== pages)
          throw fail(400, 'PDF page count could not be verified consistently.')
        const job = await prints.create({
          id,
          user_id: req.user.id,
          filename: filenameOf(req.file.originalname, format),
          public_id: asset.publicId,
          format: asset.format,
          bytes: asset.bytes,
          pages,
          copies,
          colour,
          paper,
          unit_price: unitPrice,
          total,
          note,
          status: 'submitted',
          pickup_code: String(randomInt(1000, 10000)),
          created: now(),
          updated: now(),
        })
        res.status(201).json({ job: publicPrint(job) })
      } catch (error) {
        // Reclaim the unique asset if upload succeeded but validation or the DB insert failed.
        if (attemptedUpload) {
          try {
            await storage.remove(asset?.publicId || publicId)
          } catch {
            console.error('Print upload cleanup needs maintenance.')
          }
        }
        throw error
      } finally {
        uploading.delete(req.user.id)
      }
    },
    async download(req, res) {
      const job = await owned(req)
      if (final.has(job.status) || job.cleanup !== 'retained')
        throw fail(410, 'The uploaded file is no longer available.')
      const bytes = await storage.download(job)
      res.set('Cache-Control', 'private, no-store')
      res.set('X-Content-Type-Options', 'nosniff')
      res.set('Content-Type', mime[job.format])
      res.attachment(job.filename)
      res.send(bytes)
    },
    async cancel(req, res) {
      const job = await owned(req)
      if (job.status !== 'submitted')
        throw fail(409, 'Only unaccepted print requests can be cancelled.')
      res.json({ job: publicPrint(await finish(job, 'cancelled')) })
    },
    async update(req, res) {
      const job = await owned(req)
      const status = req.body?.status
      if (!transition[job.status]?.includes(status))
        throw fail(409, 'That print status change is not allowed.')
      if (
        status === 'collected' &&
        String(req.body?.code || '') !== job.pickup_code
      )
        throw fail(400, 'Incorrect print pickup code.')
      res.json({ job: publicPrint(await finish(job, status), true) })
    },
    async retryCleanup(req, res) {
      const job = await owned(req)
      if (!final.has(job.status) || job.cleanup !== 'pending')
        throw fail(409, 'No pending cleanup for this request.')
      res.json({ job: publicPrint(await purge(job), true) })
    },
  }
}
