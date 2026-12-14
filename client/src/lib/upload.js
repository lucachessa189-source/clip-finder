import * as tus from 'tus-js-client';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase.js';

/**
 * Reads duration, size and a JPEG thumbnail from a local video file using the
 * browser's own decoder. Rejects if the browser cannot play the file.
 */
export function readVideoFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This browser cannot read that video. Try an MP4 (H.264) or WebM file.'));
    };
    const timer = setTimeout(fail, 20000);
    video.onerror = () => { clearTimeout(timer); fail(); };
    video.onloadedmetadata = () => {
      if (!Number.isFinite(video.duration) || !video.duration) { clearTimeout(timer); fail(); return; }
      video.currentTime = Math.min(1, video.duration * 0.1);
    };
    video.onseeked = () => {
      clearTimeout(timer);
      const w = 640;
      const h = Math.round((video.videoHeight / video.videoWidth) * w) || 360;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(video, 0, 0, w, h);
      canvas.toBlob((thumb) => {
        URL.revokeObjectURL(url);
        resolve({
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
          thumb,
        });
      }, 'image/jpeg', 0.8);
    };
    video.src = url;
  });
}

/**
 * Uploads a file to Supabase Storage with the resumable (TUS) protocol, which
 * handles large files and reports progress. Returns a controller with abort().
 */
export function resumableUpload({ file, bucket, path, accessToken, onProgress }) {
  let upload;
  const promise = new Promise((resolve, reject) => {
    upload = new tus.Upload(file, {
      endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: {
        authorization: `Bearer ${accessToken}`,
        apikey: SUPABASE_ANON_KEY,
        'x-upsert': 'false',
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        bucketName: bucket,
        objectName: path,
        contentType: file.type || 'video/mp4',
        cacheControl: '3600',
      },
      chunkSize: 6 * 1024 * 1024, // Supabase requires exactly 6 MB chunks
      onError: (err) => reject(new Error(friendlyUploadError(err))),
      onProgress: (sent, total) => onProgress?.(sent / total),
      onSuccess: () => resolve(),
    });
    upload.findPreviousUploads().then((previous) => {
      if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    });
  });
  return { promise, abort: () => upload?.abort(true) };
}

function friendlyUploadError(err) {
  const text = String(err?.message || err);
  if (/413|too large|Payload too large|exceeded the maximum/i.test(text)) {
    return 'The file is larger than your Supabase storage upload limit (Storage settings in the dashboard).';
  }
  return `Upload failed: ${text.split('\n')[0]}`;
}

/** Signed URLs for several files in one request: { path: url } */
export async function signedUrls(bucket, paths, expiresIn = 3600) {
  const list = paths.filter(Boolean);
  if (!list.length) return {};
  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(list, expiresIn);
  if (error) throw error;
  return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}

export const fileExtension = (name) => {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext && /^[a-z0-9]{1,5}$/.test(ext) ? ext : 'mp4';
};
