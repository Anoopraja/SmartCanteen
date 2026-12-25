import { Router } from 'express'
import { requireRole } from '../middleware/auth.middleware.js'
import { createLoginLimiter } from '../middleware/request.middleware.js'
import { createPrintUpload } from '../middleware/print-upload.middleware.js'
export function createPrintRouter(controller, requireUser) {
  const router = Router()
  const student = requireRole('student'),
    staff = requireRole('vendor', 'admin')
  router.use(requireUser)
  router.get('/config', controller.config)
  router.get('/queue', staff, controller.queue)
  router.patch('/rates', requireRole('admin'), controller.rates)
  router.get('/', student, controller.list)
  router.post(
    '/',
    student,
    controller.ensureEnabled,
    createLoginLimiter(),
    createPrintUpload(),
    controller.create,
  )
  router.get('/:id/file', controller.download)
  router.post('/:id/cancel', student, controller.cancel)
  router.patch('/:id/status', staff, controller.update)
  router.post('/:id/cleanup', staff, controller.retryCleanup)
  return router
}
