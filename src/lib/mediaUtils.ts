import { MediaType } from '../types/memory';

export function getVideoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id
        ? `https://www.youtube.com/embed/${id}?rel=0&autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1`
        : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const id = parsed.searchParams.get('v');
        return id
          ? `https://www.youtube.com/embed/${id}?rel=0&autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1`
          : null;
      }
      if (
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        const id = parsed.pathname.split('/')[2];
        return id
          ? `https://www.youtube.com/embed/${id}?rel=0&autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1`
          : null;
      }
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id && /^\d+$/.test(id)
        ? `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&loop=1`
        : null;
    }

    if (host === 'drive.google.com') {
      const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function compressImageWithTimeout(file: File, maxSide = 1600, quality = 0.85): Promise<File> {
  const isImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|avif|bmp|heic|heif)$/i.test(file.name);

  if (
    !isImage ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml' ||
    ((file.type === 'image/jpeg' || file.type === 'image/webp') && file.size <= 1.2 * 1024 * 1024)
  ) {
    return file;
  }

  const compressPromise = new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const finish = (result: File) => {
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              finish(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'memory';
            finish(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          quality
        );
      } catch {
        finish(file);
      }
    };

    img.onerror = () => finish(file);
    img.src = objectUrl;
  });

  const timeoutPromise = new Promise<File>((resolve) => {
    setTimeout(() => resolve(file), 3500);
  });

  return Promise.race([compressPromise, timeoutPromise]);
}

export async function fileToCompactDataUrl(file: File): Promise<string | null> {
  const compressed = await compressImageWithTimeout(file, 960, 0.72);
  if (!compressed.type.startsWith('image/') || compressed.size > 450 * 1024) {
    return null;
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(compressed);
  });
}

export interface UploadOptions {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
  allowLocalDataUrlFallback?: boolean;
}

function sendSingleUpload(
  file: File,
  options?: UploadOptions
): Promise<{ url: string; mediaType: MediaType }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException('تم إلغاء الرفع.', 'AbortError'));
    };

    if (options?.signal) {
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        options.onProgress(pct);
      }
    };

    xhr.timeout = 60000;

    xhr.onload = () => {
      if (options?.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
      let payload: { url?: string; mediaType?: MediaType; error?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.url && payload.mediaType) {
        options?.onProgress?.(100);
        resolve({ url: payload.url, mediaType: payload.mediaType });
      } else {
        reject(
          new Error(
            payload.error || 'تعذر رفع الملف إلى الخادم، يرجى المحاولة مرة أخرى أو وضع رابط مباشر.'
          )
        );
      }
    };

    xhr.onerror = () => {
      if (options?.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
      reject(new Error('تعذر الاتصال بالخادم أثناء رفع الملف.'));
    };

    xhr.ontimeout = () => {
      if (options?.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
      reject(new Error('استغرق رفع الملف وقتاً طويلاً، يرجى المحاولة مرة أخرى.'));
    };

    xhr.open('POST', '/api/upload');
    xhr.send(formData);
  });
}

async function sendChunkedUpload(
  file: File,
  options?: UploadOptions
): Promise<{ url: string; mediaType: MediaType }> {
  const CHUNK_SIZE = 3 * 1024 * 1024; // 3MB chunks
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    if (options?.signal?.aborted) {
      throw new DOMException('تم إلغاء الرفع.', 'AbortError');
    }

    const start = chunkIndex * CHUNK_SIZE;
    const end = Math.min(file.size, start + CHUNK_SIZE);
    const slice = file.slice(start, end);

    const formData = new FormData();
    formData.append('uploadId', uploadId);
    formData.append('chunkIndex', String(chunkIndex));
    formData.append('totalChunks', String(totalChunks));
    formData.append('originalname', file.name || 'video.mp4');
    formData.append('mimeType', file.type || 'video/mp4');
    formData.append('chunk', slice, file.name || 'chunk.bin');

    const response = await fetch('/api/upload-chunk', {
      method: 'POST',
      body: formData,
      signal: options?.signal,
    });

    const data = (await response.json().catch(() => ({}))) as {
      done?: boolean;
      url?: string;
      mediaType?: MediaType;
      error?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'تعذر رفع الفيديو، يرجى المحاولة مرة أخرى.');
    }

    const pct = Math.min(99, Math.round(((chunkIndex + 1) / totalChunks) * 100));
    options?.onProgress?.(pct);

    if (data.done && data.url && data.mediaType) {
      options?.onProgress?.(100);
      return { url: data.url, mediaType: data.mediaType };
    }
  }

  throw new Error('لم يكتمل تجميع الملف على الخادم.');
}

export async function uploadMediaFile(
  file: File,
  options?: UploadOptions
): Promise<{ url: string; mediaType: MediaType }> {
  const preparedFile = await compressImageWithTimeout(file);

  if (options?.signal?.aborted) {
    throw new DOMException('تم إلغاء الرفع.', 'AbortError');
  }

  try {
    if (preparedFile.size > 4 * 1024 * 1024) {
      return await sendChunkedUpload(preparedFile, options);
    }
    return await sendSingleUpload(preparedFile, options);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (options?.allowLocalDataUrlFallback) {
      const fallbackUrl = await fileToCompactDataUrl(preparedFile);
      if (fallbackUrl) {
        options?.onProgress?.(100);
        return { url: fallbackUrl, mediaType: 'image' };
      }
    }
    throw err;
  }
}
