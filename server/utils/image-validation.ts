import sharp from 'sharp';

export interface ImageValidationResult {
  isValid: boolean;
  error?: string;
  metadata?: {
    width: number;
    height: number;
    format: string;
  };
}

export async function validateImage(
  buffer: Buffer,
  expectedWidth: number,
  expectedHeight: number
): Promise<ImageValidationResult> {
  try {
    const metadata = await sharp(buffer).metadata();

    if (!metadata.width || !metadata.height || !metadata.format) {
      return {
        isValid: false,
        error: 'Unable to read image metadata'
      };
    }

    if (metadata.format !== 'png' && metadata.format !== 'jpeg' && metadata.format !== 'jpg') {
      return {
        isValid: false,
        error: 'Image must be in PNG or JPG format'
      };
    }

    if (metadata.width !== expectedWidth || metadata.height !== expectedHeight) {
      return {
        isValid: false,
        error: `Image must be exactly ${expectedWidth}×${expectedHeight} pixels (received ${metadata.width}×${metadata.height})`
      };
    }

    return {
      isValid: true,
      metadata: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format
      }
    };
  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Failed to validate image'
    };
  }
}
