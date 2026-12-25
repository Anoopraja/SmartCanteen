export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' })
}
export function handleError(err, req, res, next) {
  if (err.code === 11000)
    return res
      .status(409)
      .json({ message: 'That account or record already exists.' })
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ message: err.message })
  if (err.exposeSafeMessage && [502, 503].includes(err.status))
    return res.status(err.status).json({ message: err.message })
  console.error('Server request failed:', err.message)
  res.status(500).json({ message: 'Unexpected server error.' })
}
