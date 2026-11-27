'use strict';

/** Compact media representation for API responses. */
const media = (file) => {
  if (!file) return null;
  if (Array.isArray(file)) return file.map(media);
  const { id, url, alternativeText, width, height, formats, mime } = file;
  return { id, url, alternativeText, width, height, mime, formats: formats || null };
};

module.exports = { media };
