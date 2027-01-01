import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

export async function prepareProductImage(buffer: Buffer) {
  try {
    const img = sharp(buffer, { limitInputPixels: 25000000 });
    const metadata = await img.metadata();
    if (!['jpeg', 'webp', 'png', 'avif', 'heif'].includes(metadata.format || '')) throw Error();
    return await img
      .rotate()
      .resize({ width: 720, height: 720, fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    throw new BadRequestException('Chọn ảnh JPEG, PNG hoặc WebP tối đa 5 MB và 25 megapixel.');
  }
}
