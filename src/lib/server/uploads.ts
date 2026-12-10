import { resolve } from 'node:path';

export const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR ?? 'uploads');
export const MAX_UPLOAD = 50 * 1024 * 1024;
export const ALLOWED_EXT = ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx', 'vsd', 'vsdx', 'png', 'jpg', 'jpeg'];
