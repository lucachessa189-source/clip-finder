// Demo build only: stands in for tus-js-client. "Uploads" the file into the in-memory
// demo storage with believable progress.
import { demoStore } from './demoClient.js';

export class Upload {
  constructor(file, options) {
    this.file = file;
    this.options = options;
    this.timer = null;
  }

  findPreviousUploads() { return Promise.resolve([]); }

  resumeFromPreviousUpload() {}

  start() {
    const { metadata, onProgress, onSuccess } = this.options;
    const total = this.file.size || 1;
    let sent = 0;
    this.timer = setInterval(() => {
      sent = Math.min(total, sent + total / 12);
      onProgress?.(sent, total);
      if (sent >= total) {
        clearInterval(this.timer);
        demoStore.putFile(metadata.bucketName, metadata.objectName, this.file);
        onSuccess?.();
      }
    }, 120);
  }

  abort() {
    clearInterval(this.timer);
    this.options.onError?.(new Error('Upload cancelled'));
    return Promise.resolve();
  }
}
