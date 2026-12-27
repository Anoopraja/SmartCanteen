import { Router } from 'express';
import * as c from '../controllers/printController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';

const router = Router();
router.get('/', auth('student', 'canteen'), c.listJobs);
router.post('/', auth('student'), upload('file', ['application/pdf'], 10), validate(s.printJob), c.createJob);
router.get('/:id/file', auth('canteen'), c.getFileUrl);
router.patch('/:id/status', auth('canteen'), validate(s.printStatus), c.updateJob);
router.delete('/:id', auth('student'), c.cancelJob);
export default router;
