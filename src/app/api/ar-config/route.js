import { NextResponse } from 'next/server';
import { SAMPLE_PRODUCTS } from '@/types';

export const dynamic = 'force-static';

export async function GET() {
  // Filter products that have AR data enabled
  const arProducts = SAMPLE_PRODUCTS.filter(product => product.arData && product.arData.enabled);

  // Map them into the format expected by the AR engine
  const artworks = arProducts.map(product => {
    return {
      id: product.id,
      targetIndex: product.arData.targetIndex,
      name: product.name,
      artist: "NovaFrame", // Default or fetch from product if available
      collection: product.category,
      video: product.arData.video,
      thumbnail: product.imageUrl, // Use the product's image as thumbnail
      crop: product.arData.crop || {
        repeat: "1 1",
        offset: "0 0"
      },
      plane: product.arData.plane || {
        width: 1,
        height: 1
      }
    };
  });

  const config = {
    version: "2.0",
    description: "NovaFrame AR Dynamic Configuration",
    // In production, this file is the compiled .mind file containing all targets
    compiledTarget: "/ar/targets/targets.mind", 
    settings: {
      maxTrack: 2,
      filterMinCF: 0.0001,
      filterBeta: 1000,
      warmupTolerance: 5,
      missTolerance: 8
    },
    artworks: artworks
  };

  return NextResponse.json(config);
}
