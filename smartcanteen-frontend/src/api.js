import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'X-Requested-With': 'SmartCanteen' },
});

async function request(path, method = 'GET', body) {
  try {
    const res = await client.request({
      url: path,
    method,
      data: body,
    });
    return res.status === 204 ? null : res.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Request failed');
  }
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
