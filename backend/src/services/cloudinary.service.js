import { v2 as cloudinary } from 'cloudinary'
import { fail } from '../utils/http.js'

const MAX_BYTES = 4 * 1024 * 1024
export { MAX_BYTES }

function credentials() {
  if (process.env.CLOUDINARY_URL) {
    const url = new URL(process.env.CLOUDINARY_URL)
    if (
      url.protocol !== 'cloudinary:' ||
      !url.username ||
      !url.password ||
      !url.hostname
    )
      throw new Error('Invalid CLOUDINARY_URL')
    return {
      cloud_name: url.hostname,
      api_key: decodeURIComponent(url.username),
      api_secret: decodeURIComponent(url.password),
    }
  }
  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = process.env
  return cloud_name && api_key && api_secret
    ? { cloud_name, api_key, api_secret }
    : null
}
export function createPrintStorage(config) {
  // An injected adapter is used only by disposable integration tests.
  if (config.printStorage && !config.production) return config.printStorage
  let creds = null
  try {
    creds = credentials()
  } catch {
    console.error('Print storage configuration is invalid.')
  }
  if (creds) cloudinary.config({ ...creds, secure: true })
  const enabled =
    !!creds &&
    config.printUploadsEnabled &&
    !config.demoMode &&
    (!config.production || config.printPersistenceConfirmed)
  const reason = enabled
    ? ''
    : config.demoMode
      ? 'Print uploads are disabled in the hosted demo until secure file retention is configured.'
      : 'Print uploads are not configured. Ask the canteen administrator to enable secure storage.'
  return {
    enabled,
    reason,
    configured: !!creds,
    async upload(buffer, publicId, format) {
      if (!enabled) throw fail(503, reason)
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            type: 'authenticated',
            public_id: publicId,
            overwrite: false,
            allowed_formats: ['pdf', 'png', 'jpg', 'jpeg'],
          },
          (error, result) => (error ? reject(error) : resolve(result)),
        )
        stream.end(buffer)
      }).catch(() => {
        throw fail(502, 'Private file upload failed. Please try again.')
      })
      if (
        !result ||
        result.type !== 'authenticated' ||
        result.resource_type !== 'image' ||
        !result.public_id
      ) {
        throw fail(502, 'Storage did not confirm a protected asset.')
      }
      const actual = result.format === 'jpeg' ? 'jpg' : result.format
      if (actual !== format)
        throw fail(400, 'The document format did not match the file contents.')
      return {
        publicId: result.public_id,
        format: actual,
        bytes: result.bytes || buffer.length,
        pages:
          format === 'pdf'
            ? Number.isInteger(result.pages) && result.pages > 0
              ? result.pages
              : null
            : 1,
      }
    },
    async download(job) {
      if (!creds) throw fail(503, 'Secure file storage is not configured.')
      // This signed URL is used only by the server and never sent to the browser.
      const url = cloudinary.utils.private_download_url(
        job.public_id,
        job.format,
        {
          resource_type: 'image',
          type: 'authenticated',
          expires_at: Math.floor(Date.now() / 1000) + 60,
          attachment: true,
        },
      )
      const response = await fetch(url, {
        signal: AbortSignal.timeout(20000),
      }).catch(() => {
        throw fail(502, 'Unable to download the file from protected storage.')
      })
      if (!response.ok)
        throw fail(
          502,
          'Private download is unavailable. Verify Cloudinary PDF delivery settings.',
        )
      const length = Number(response.headers.get('content-length') || 0)
      if (length > MAX_BYTES)
        throw fail(502, 'Stored file exceeds size limits.')
      const chunks = []
      let bytes = 0
      for await (const chunk of response.body) {
        bytes += chunk.length
        if (bytes > MAX_BYTES)
          throw fail(502, 'Stored file exceeds size limits.')
        chunks.push(Buffer.from(chunk))
      }
      return Buffer.concat(chunks)
    },
    async remove(publicId) {
      if (!creds) throw new Error('Print storage unavailable')
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        type: 'authenticated',
        invalidate: true,
      })
      if (!['ok', 'not found'].includes(result.result))
        throw new Error('Protected asset deletion failed')
    },
  }
}
