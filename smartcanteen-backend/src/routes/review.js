import { Router } from 'express';
import * as c from '../controllers/reviewController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';

const router = Router();
const media = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
router.get('/', auth('student', 'canteen'), c.listReviews);
router.post('/', auth('student'), upload('media', media, 25, false), validate(s.review), c.addReview);
export default router;
