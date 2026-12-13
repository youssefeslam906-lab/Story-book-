import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const TMP_CHUNKS_DIR = path.join(UPLOADS_DIR, 'tmp');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'saved-book.json');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(TMP_CHUNKS_DIR)) {
  fs.mkdirSync(TMP_CHUNKS_DIR, { recursive: true });
}
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.heic',
  '.heif',
  '.avif',
  '.bmp',
]);

const VIDEO_EXTENSIONS = new Set([
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.3gp',
  '.ogg',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'video/3gpp': '.3gp',
  'video/ogg': '.ogg',
};

function classifyByMeta(mimeRaw: string, originalname: string): { kind: 'image' | 'video'; ext: string } | null {
  const mime = (mimeRaw || '').toLowerCase();
  const origExt = path.extname(originalname || '').toLowerCase();

  if (mime.startsWith('image/') && mime !== 'image/svg+xml') {
    return { kind: 'image', ext: MIME_TO_EXT[mime] || (IMAGE_EXTENSIONS.has(origExt) ? origExt : '.jpg') };
  }
  if (mime.startsWith('video/')) {
    return { kind: 'video', ext: MIME_TO_EXT[mime] || (VIDEO_EXTENSIONS.has(origExt) ? origExt : '.mp4') };
  }
  if (IMAGE_EXTENSIONS.has(origExt)) {
    return { kind: 'image', ext: origExt };
  }
  if (VIDEO_EXTENSIONS.has(origExt)) {
    return { kind: 'video', ext: origExt };
  }
  return null;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const info = classifyByMeta(file.mimetype, file.originalname);
    const ext = info?.ext || '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 30 * 1024 * 1024, // 30MB for single-shot uploads (larger videos use /api/upload-chunk)
  },
  fileFilter: (_req, file, cb) => {
    if (classifyByMeta(file.mimetype, file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('صيغة الملف غير مدعومة. يرجى اختيار صورة أو فيديو.'));
    }
  },
});

const chunkUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max per chunk
  },
});

app.use(express.json({ limit: '6mb' }));

const DIST_SNAPSHOT_PATH = path.resolve(process.cwd(), 'dist', 'data', 'saved-book.json');
const PUBLIC_UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const DIST_UPLOADS_DIR = path.resolve(process.cwd(), 'dist', 'uploads');

app.get('/api/book-snapshot', async (_req, res) => {
  try {
    const targetPath = fs.existsSync(SNAPSHOT_PATH)
      ? SNAPSHOT_PATH
      : fs.existsSync(DIST_SNAPSHOT_PATH)
        ? DIST_SNAPSHOT_PATH
        : null;
    if (!targetPath) {
      res.status(404).json({ exists: false });
      return;
    }
    const raw = await fs.promises.readFile(targetPath, 'utf8');
    const parsed = JSON.parse(raw) as { book?: unknown; pages?: unknown };
    if (!parsed?.book || !Array.isArray(parsed?.pages)) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json({ book: parsed.book, pages: parsed.pages });
  } catch {
    res.status(500).json({ error: 'تعذر قراءة النسخة المحفوظة.' });
  }
});

app.post('/api/book-snapshot', async (req, res) => {
  try {
    const body = req.body as { book?: Record<string, unknown>; pages?: unknown[] };
    if (
      !body ||
      !body.book ||
      typeof body.book !== 'object' ||
      typeof body.book.title !== 'string' ||
      !Array.isArray(body.pages)
    ) {
      res.status(400).json({ error: 'بيانات الكتاب غير صالحة.' });
      return;
    }
    await fs.promises.writeFile(
      SNAPSHOT_PATH,
      JSON.stringify({ book: body.book, pages: body.pages }, null, 2),
      'utf8'
    );
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'تعذر حفظ نسخة الكتاب.' });
  }
});

// Serve uploaded photos & videos with range support for video seeking
const uploadsStaticOptions = {
  acceptRanges: true,
  maxAge: '7d',
  setHeaders: (res: express.Response, filePath: string) => {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.m4v') {
      res.setHeader('Content-Type', 'video/mp4');
    } else if (ext === '.mov') {
      res.setHeader('Content-Type', 'video/quicktime');
    }
  },
};
const PUBLIC_ASSETS_AISTUDIO_DIR = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
const DIST_ASSETS_AISTUDIO_DIR = path.resolve(process.cwd(), 'dist', 'assets', 'aistudio');

app.use('/uploads', express.static(UPLOADS_DIR, uploadsStaticOptions));
if (fs.existsSync(PUBLIC_UPLOADS_DIR)) {
  app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, uploadsStaticOptions));
}
if (fs.existsSync(DIST_UPLOADS_DIR)) {
  app.use('/uploads', express.static(DIST_UPLOADS_DIR, uploadsStaticOptions));
}
if (fs.existsSync(PUBLIC_ASSETS_AISTUDIO_DIR)) {
  app.use('/assets/aistudio', express.static(PUBLIC_ASSETS_AISTUDIO_DIR, { acceptRanges: true, maxAge: '7d' }));
}
if (fs.existsSync(DIST_ASSETS_AISTUDIO_DIR)) {
  app.use('/assets/aistudio', express.static(DIST_ASSETS_AISTUDIO_DIR, { acceptRanges: true, maxAge: '7d' }));
}

app.post('/api/upload', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'حجم الملف كبير للرفع المباشر.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'فشل رفع الملف.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'لم يتم اختيار ملف للرفع.' });
      return;
    }

    const classified = classifyByMeta(req.file.mimetype, req.file.originalname);
    const mediaType = classified?.kind || 'image';
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      mediaType,
    });
  });
});

// Chunked upload for large videos (bypasses proxy 32MB limit)
app.post('/api/upload-chunk', (req, res) => {
  chunkUpload.single('chunk')(req, res, async (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'فشل رفع الجزء.' });
      return;
    }

    const uploadId = String(req.body?.uploadId || '');
    const chunkIndex = Number(req.body?.chunkIndex);
    const totalChunks = Number(req.body?.totalChunks);
    const originalname = String(req.body?.originalname || 'video.mp4');
    const mimeType = String(req.body?.mimeType || 'video/mp4');

    if (!/^[a-zA-Z0-9_-]{6,64}$/.test(uploadId)) {
      res.status(400).json({ error: 'معرف الرفع غير صالح.' });
      return;
    }
    if (!Number.isInteger(chunkIndex) || !Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 100) {
      res.status(400).json({ error: 'بيانات تقسيم الملف غير صالحة.' });
      return;
    }
    if (!req.file?.buffer) {
      res.status(400).json({ error: 'الجزء المرفوع فارغ.' });
      return;
    }

    const classified = classifyByMeta(mimeType, originalname);
    if (!classified) {
      res.status(400).json({ error: 'صيغة الملف غير مدعومة.' });
      return;
    }

    const partPath = path.join(TMP_CHUNKS_DIR, `${uploadId}.part`);
    try {
      if (chunkIndex === 0 && fs.existsSync(partPath)) {
        await fs.promises.unlink(partPath);
      }
      await fs.promises.appendFile(partPath, req.file.buffer);

      if (chunkIndex === totalChunks - 1) {
        const finalName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${classified.ext}`;
        const finalPath = path.join(UPLOADS_DIR, finalName);
        await fs.promises.rename(partPath, finalPath);
        res.status(201).json({
          done: true,
          url: `/uploads/${finalName}`,
          mediaType: classified.kind,
        });
        return;
      }

      res.status(200).json({ done: false, chunkIndex });
    } catch {
      res.status(500).json({ error: 'تعذر حفظ أجزاء الملف على الخادم.' });
    }
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Love Memory Book server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
