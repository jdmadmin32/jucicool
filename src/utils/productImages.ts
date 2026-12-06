import { Product } from '../types';

const DEFAULT_FALLBACK_IMAGES = new Set([
  '/images/products/mango-bottle.png',
  '/images/products/shot-mango-bottle.png',
]);

function isUnusedDefaultFallback(url: string | null | undefined, product: Partial<Product>): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;

  const hasUploadedExtra = Array.isArray(product.extra_images) && product.extra_images.some(Boolean);
  const isMangoProduct = (product.name || '').toLowerCase().includes('mango');

  if (hasUploadedExtra && !isMangoProduct && DEFAULT_FALLBACK_IMAGES.has(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Returns the deduplicated gallery images for a product, omitting legacy
 * default mango placeholder paths whenever uploaded photos are present.
 */
export function getProductGalleryImages(product: Partial<Product>): string[] {
  const candidates: string[] = [];

  if (product.image_url && !isUnusedDefaultFallback(product.image_url, product)) {
    candidates.push(product.image_url.trim());
  }
  if (product.shot_image_url && !isUnusedDefaultFallback(product.shot_image_url, product)) {
    candidates.push(product.shot_image_url.trim());
  }
  if (Array.isArray(product.extra_images)) {
    for (const img of product.extra_images) {
      if (img && img.trim()) {
        candidates.push(img.trim());
      }
    }
  }

  return Array.from(new Set(candidates));
}

/**
 * Returns the primary thumbnail/card image URL for a product.
 */
export function getProductPrimaryImage(product: Partial<Product>): string {
  const shot = !isUnusedDefaultFallback(product.shot_image_url, product)
    ? product.shot_image_url!.trim()
    : '';
  const primary = !isUnusedDefaultFallback(product.image_url, product)
    ? product.image_url!.trim()
    : '';
  const firstExtra = Array.isArray(product.extra_images)
    ? product.extra_images.find((u) => Boolean(u && u.trim()))?.trim() || ''
    : '';

  if (primary.startsWith('data:')) {
    return primary;
  }
  return shot || primary || firstExtra || product.image_url || '';
}
