import multer from 'multer'
import { MAX_BYTES } from '../services/cloudinary.service.js'
import { fail } from '../utils/http.js'

export function createPrintUpload() {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_BYTES,
      files: 1,
      fields: 5,
      parts: 6,
      fieldSize: 256,
    },
  }).single('file')
  return (req, res, next) =>
    upload(req, res, (error) => {
      if (error)
        return next(
          fail(
            error.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
            error.code === 'LIMIT_FILE_SIZE'
              ? 'File must be no larger than 4 MB.'
              : 'Upload one PDF, JPG or PNG file and valid print options.',
          ),
        )
      next()
    })
}
export function formatOf(buffer) {
  if (buffer.subarray(0, 5).toString() === '%PDF-') return 'pdf'
  if (
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'png'
  if (
    buffer.length > 3 &&
    buffer[0] === 255 &&
    buffer[1] === 216 &&
    buffer[2] === 255
  )
    return 'jpg'
  return null
}
