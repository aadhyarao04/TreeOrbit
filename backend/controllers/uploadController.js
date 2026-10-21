import asyncHandler from 'express-async-handler';
import crypto from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getImageExtension } from '../utils/imageValidation.js';

const uploadsDirectory = fileURLToPath(new URL('../uploads/', import.meta.url));

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Choose an image to upload');
  }

  const extension = getImageExtension(req.file.buffer);
  if (!extension) {
    res.status(400);
    throw new Error('Only valid JPEG, PNG, or WebP images are supported');
  }

  const filename = `${crypto.randomUUID()}.${extension}`;
  await mkdir(uploadsDirectory, { recursive: true });
  await writeFile(path.join(uploadsDirectory, filename), req.file.buffer, { flag: 'wx' });

  res.status(201).json({ url: `/uploads/${filename}` });
});
