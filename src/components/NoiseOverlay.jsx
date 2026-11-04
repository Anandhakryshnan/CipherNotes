import React from 'react';

export default function NoiseOverlay() {
  return (
    <div 
      className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.035] mix-blend-difference"
      aria-hidden="true"
    >
      <svg className="absolute inset-0 h-full w-full">
        <filter id="noiseFilterLayer">
          <feTurbulence 
            type="fractalNoise" 
            baseFrequency="0.8" 
            numOctaves="3" 
            stitchTiles="stitch" 
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#noiseFilterLayer)" />
      </svg>
    </div>
  );
}

