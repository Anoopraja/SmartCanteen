const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, method = 'GET', body) {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method,
    credentials: 'include',
    headers: { 'X-Requested-With': 'SmartCanteen', ...(body && !isForm && { 'Content-Type': 'application/json' }) },
    body: isForm ? body : body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  profile: () => request('/profile'),
  updateProfile: (b) => request('/profile', 'PATCH', b),
  login: (b) => request('/auth/login', 'POST', b),
  register: (b) => request('/auth/register', 'POST', b),
  logout: () => request('/auth/logout', 'POST'),
  hostels: () => request('/hostels'),
  menu: () => request('/menu'),
  addItem: (b) => request('/menu', 'POST', b),
  updateItem: (id, b) => request(`/menu/${id}`, 'PATCH', b),
  orders: () => request('/orders'),
  placeOrder: (items) => request('/orders', 'POST', { items }),
  orderStatus: (id, status) => request(`/orders/${id}/status`, 'PATCH', { status }),
  cancelOrder: (id) => request(`/orders/${id}/cancel`, 'PATCH'),
  prints: () => request('/prints'),
  createPrint: (form) => request('/prints', 'POST', form),
  printFile: (id) => request(`/prints/${id}/file`),
  printStatus: (id, status) => request(`/prints/${id}/status`, 'PATCH', { status }),
  cancelPrint: (id) => request(`/prints/${id}`, 'DELETE'),
  reviews: () => request('/reviews'),
  addReview: (form) => request('/reviews', 'POST', form),
  addHostel: (b) => request('/admin/hostels', 'POST', b),
  addCanteen: (b) => request('/admin/canteens', 'POST', b),
  users: () => request('/admin/users'),
  block: (id, blocked) => request(`/admin/users/${id}/block`, 'PATCH', { blocked }),
};
