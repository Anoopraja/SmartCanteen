import { PDFDocument } from 'pdf-lib';
import cloudinary, { uploadBuffer } from '../config/cloudinary.js';
import PrintJob from '../models/PrintJob.js';
import { ApiError } from '../utils/index.js';

const fileOptions = { resource_type: 'raw', type: 'private' };
const removeFile = (id) => cloudinary.uploader.destroy(id, { ...fileOptions, invalidate: true });

export const createJob = async (req, res) => {
  let pages;
  try {
    pages = (await PDFDocument.load(req.file.buffer)).getPageCount();
  } catch {
    throw new ApiError(400, 'PDF is corrupt or password protected');
  }
  const { copies, color } = req.body;
  const rate = Number(color ? process.env.RATE_COLOR : process.env.RATE_BW);
  const { public_id } = await uploadBuffer(req.file.buffer, {
    ...fileOptions, folder: 'prints', public_id: `${crypto.randomUUID()}.pdf`,
  });
  try {
    const job = await PrintJob.create({
      student: req.user.id, hostel: req.user.hostel, fileName: req.file.originalname,
      publicId: public_id, pages, copies, color, total: pages * copies * rate,
    });
    res.status(201).json(job);
  } catch (err) {
    await removeFile(public_id);
    throw err;
  }
};

export const listJobs = async (req, res) => {
  const filter = req.user.role === 'student' ? { student: req.user.id } : { hostel: req.user.hostel };
  res.json(await PrintJob.find(filter).select('-publicId').sort('-createdAt').limit(100).populate('student', 'name'));
};

export const getFileUrl = async (req, res) => {
  const job = await PrintJob.findOne({ _id: req.params.id, hostel: req.user.hostel, status: { $in: ['pending', 'printed'] } });
  if (!job) throw new ApiError(404, 'File not found');
  const url = cloudinary.utils.private_download_url(job.publicId, '', {
    ...fileOptions, expires_at: Math.floor(Date.now() / 1000) + 300,
  });
  res.json({ url });
};

export const updateJob = async (req, res) => {
  const { status } = req.body;
  const from = status === 'printed' ? 'pending' : 'printed';
  const job = await PrintJob.findOneAndUpdate(
    { _id: req.params.id, hostel: req.user.hostel, status: from }, { status }, { new: true });
  if (!job) throw new ApiError(409, 'Invalid status change');
  if (status === 'collected') await removeFile(job.publicId);
  res.json({ id: job.id, status: job.status });
};

export const cancelJob = async (req, res) => {
  const job = await PrintJob.findOneAndUpdate(
    { _id: req.params.id, student: req.user.id, status: 'pending' }, { status: 'cancelled' });
  if (!job) throw new ApiError(409, 'Cannot cancel now');
  await removeFile(job.publicId);
  res.status(204).end();
};
