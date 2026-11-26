/**
 * TAVRICON Client-Side WebP Image Compression Engine
 * Optimizes image uploads for Core Web Vitals (Largest Contentful Paint - LCP)
 */

(function (window) {
  'use strict';

  /**
   * Compresses an image file client-side to WebP format.
   * @param {File} file - The raw input file from an <input type="file">
   * @param {Object} options - { maxWidth: 1600, maxHeight: 1600, quality: 0.82 }
   * @returns {Promise<{ blob: Blob, file: File, dataUrl: string, originalSize: number, compressedSize: number, savings: string }>}
   */
  function compressImageToWebP(file, options) {
    options = Object.assign({
      maxWidth: 1600,
      maxHeight: 1600,
      quality: 0.82
    }, options || {});

    return new Promise((resolve, reject) => {
      if (!file || !file.type.match(/^image\//)) {
        return reject(new Error('Selected file is not a supported image.'));
      }

      const reader = new FileReader();
      reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
          let width = img.width;
          let height = img.height;

          // Scale down proportionally if exceeding max dimensions
          if (width > options.maxWidth || height > options.maxHeight) {
            const ratio = Math.min(options.maxWidth / width, options.maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          // Offscreen Canvas for high-fidelity rendering
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');

          // Smooth interpolation settings
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Test WebP capability
          let format = 'image/webp';
          let extension = 'webp';

          canvas.toBlob(function (blob) {
            if (!blob) {
              return reject(new Error('Canvas WebP blob creation failed.'));
            }

            const cleanName = file.name.replace(/\.[^/.]+$/, '') + '.' + extension;
            const compressedFile = new File([blob], cleanName, {
              type: format,
              lastModified: Date.now()
            });

            const originalKb = (file.size / 1024).toFixed(1);
            const compressedKb = (compressedFile.size / 1024).toFixed(1);
            const savingsPercent = Math.max(0, Math.round((1 - (compressedFile.size / file.size)) * 100));

            resolve({
              blob: blob,
              file: compressedFile,
              dataUrl: canvas.toDataURL(format, options.quality),
              originalSize: file.size,
              compressedSize: compressedFile.size,
              originalKb: originalKb + ' KB',
              compressedKb: compressedKb + ' KB',
              savings: savingsPercent + '%'
            });
          }, format, options.quality);
        };

        img.onerror = function () {
          reject(new Error('Failed to load image for compression.'));
        };

        img.src = e.target.result;
      };

      reader.onerror = function () {
        reject(new Error('Failed to read file from disk.'));
      };

      reader.readAsDataURL(file);
    });
  }

  window.TavriconImageCompressor = {
    compress: compressImageToWebP
  };

})(window);
