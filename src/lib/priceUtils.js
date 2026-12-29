import { SIZE_PRICES, FINISH_PRICES } from '@/types';

/**
 * Centralized pricing engine for NovaFrame artifacts.
 * Formula: (Base + Size_Offset + Finish_Offset + Variant_Offset) * Count
 * 
 * @param {Object} product - The base product object
 * @param {Object} config - Configuration details { size, finish, variant, variantIndex, count }
 * @returns {number} - The calculated total price
 */
export function calculateArtifactPrice(product, config = {}) {
  if (!product) return 0;

  // Las piezas ya impresas tienen precio cerrado. Sin esto se les sumaba el cargo
  // por medida del catálogo: una de 60x80 pasaba de $690 a $990 al abrirla.
  if (product.inStock) return product.price;
  
  const basePrice = product.price || 185;
  
  // 1. Size Offset
  const sizeOffset = SIZE_PRICES[config.size] || 0;
  
  let finishOffset = FINISH_PRICES[config.finish] || 0;
  let currentBasePlusSize = basePrice + sizeOffset;

  // 3. Variant Offset
  // Standard PBN reduction is -$20
  let variantOffset = 0;
  const isPBN = config.variant?.toLowerCase().includes('pbn') || 
                config.variantIndex === 1 || 
                (config.variant === 'ALPHA' && config.variantIndex === 1); // For Holodeck Alpha/Beta
                
  if (isPBN) {
    variantOffset = -20;
  }

  // 4. Frame Offset
  // Any frame selection other than 'ninguno' or null adds $150
  const frameOffset = (config.frame && config.frame !== 'ninguno') ? 150 : 0;
  
  // 5. LED Offset
  const ledOffset = (config.led && config.led !== 'none') ? 200 : 0;
  
  // 6. Layout Count (Single, Duo, Trio)
  const count = config.count || 1;
  
  return (currentBasePlusSize + finishOffset + variantOffset + frameOffset + ledOffset) * count;
}
