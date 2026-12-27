import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { ApiError } from '../utils/index.js';

// Checks real file content, not the client-supplied mimetype
export const upload = (field, types, maxMB, required = true) => [
  multer({ storage: multer.memoryStorage(), limits: { fileSize: maxMB * 1024 * 1024, files: 1 } }).single(field),
  async (req, res, next) => {
    if (!req.file) {
      if (required) throw new ApiError(400, `${field} is required`);
      return next();
    }
    const type = await fileTypeFromBuffer(req.file.buffer);
    if (!types.includes(type?.mime)) throw new ApiError(400, 'Invalid file type');
    req.file.mime = type.mime;
    next();
  },
];
