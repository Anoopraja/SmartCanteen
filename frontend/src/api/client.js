export async function api(path, { method = 'GET', body } = {}) {
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers:
      method === 'GET' || multipart
        ? {}
        : { 'Content-Type': 'application/json' },
    ...(method === 'GET'
      ? {}
      : { body: multipart ? body : JSON.stringify(body ?? {}) }),
  })
  const result = await res
    .json()
    .catch(() => ({ message: 'Unable to reach the API.' }))
  if (!res.ok)
    throw Object.assign(new Error(result.message || 'Something went wrong'), {
      status: res.status,
    })
  return result
}
