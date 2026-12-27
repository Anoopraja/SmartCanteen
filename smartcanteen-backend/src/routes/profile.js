import { Router } from 'express';
import * as c from '../controllers/profileController.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/common.js';
import { profileUpdate } from '../utils/schemas.js';

const router = Router();
router.get('/', auth(), c.getProfile);
router.patch('/', auth(), validate(profileUpdate), c.updateProfile);
export default router;