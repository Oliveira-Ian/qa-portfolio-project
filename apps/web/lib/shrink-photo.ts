/** Enough to read a nameplate and to print; a phone's photo is three times that. */
const LONGEST_SIDE = 1600;
const QUALITY = 0.8;

/**
 * A chosen picture as the JPEG that is sent: smaller, upright, and without the
 * camera's metadata (its location included). Browser only. Throws when the
 * browser cannot read the file as an image.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');

  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas is not available');
  }

  // A transparent PNG would turn black as a JPEG.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be encoded'))),
      'image/jpeg',
      QUALITY,
    );
  });
}
