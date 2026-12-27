import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const email = z.string().trim().toLowerCase().email();
const name = z.string().trim().min(2).max(60);

export const registration = z.object({ name, email, password: z.string().min(8).max(72) });
export const account = registration.extend({ hostel: id });
export const login = z.object({ email, password: z.string().min(1).max(72) });
export const profileUpdate = z.object({
  name,
  phone: z.string().trim().max(20).regex(/^\+?[0-9 ()-]{7,20}$/).or(z.literal('')).optional(),
});
export const hostel = z.object({ name });
export const item = z.object({ name, price: z.number().int().min(1).max(10000), available: z.boolean().optional() });
export const itemUpdate = item.partial();
export const order = z.object({
  items: z.array(z.object({ menuItem: id, qty: z.number().int().min(1).max(20) })).min(1).max(20),
});
export const orderStatus = z.object({ status: z.enum(['accepted', 'preparing', 'ready', 'collected']) });
export const printJob = z.object({
  copies: z.coerce.number().int().min(1).max(50),
  color: z.enum(['true', 'false']).transform((v) => v === 'true'),
});
export const printStatus = z.object({ status: z.enum(['printed', 'collected']) });
export const review = z.object({
  orderId: id,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});
export const block = z.object({ blocked: z.boolean() });
