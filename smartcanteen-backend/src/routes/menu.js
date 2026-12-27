import { Router } from 'express';
import * as c from '../controllers/menuController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';

const router = Router();
router.get('/', auth('student', 'canteen'), c.listMenu);
router.post('/', auth('canteen'), validate(s.item), c.addItem);
router.patch('/:id', auth('canteen'), validate(s.itemUpdate), c.updateItem);
export default router;
