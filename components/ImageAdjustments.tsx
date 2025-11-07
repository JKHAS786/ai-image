import React from 'react';

export interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  sharpness: number;
  blur: number;
}

interface ImageAdjustmentsProps {
  adjustments: Adjustments;
  onAdjustmentsChange: (adjustments: Adjustments) => void;
  disabled?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

// --- COLOR CONVERSION HELPERS ---
const hexToHSL = (hex: string): { h: number, s: number, l: number } => {
    // Convert hex to RGB first
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
        r = parseInt("0x" + hex[1] + hex[1]);
        g = parseInt("0x" + hex[2] + hex[2]);
        b = parseInt("0x" + hex[3] + hex[3]);
    } else if (hex.length === 7) {
        r = parseInt("0x" + hex[1] + hex[2]);
        g = parseInt("0x" + hex[3] + hex[4]);
        b = parseInt("0x" + hex[5] + hex[6]);
    }

    // Then convert RGB to HSL
    r /= 255;
    g /= 255;
    b /= 255;
    const cmin = Math.min(r, g, b);
    const cmax = Math.max(r, g, b);
    const delta = cmax - cmin;
    let h = 0, s = 0, l = 0;

    if (delta === 0) h = 0;
    else if (cmax === r) h = ((g - b) / delta) % 6;
    else if (cmax === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;

    h = Math.round(h * 60);
    if (h < 0) h += 360;

    l = (cmax + cmin) / 2;
    s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
    s = +(s * 100).toFixed(1);
    l = +(l * 100).toFixed(1);

    return { h, s, l };
};

const hslToHex = (h: number, s: number, l: number): string => {
    s /= 100;
    l /= 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;

    if (h >= 0 && h < 60) { [r, g, b] = [c, x, 0]; }
    else if (h >= 60 && h < 120) { [r, g, b] = [x, c, 0]; }
    else if (h >= 120 && h < 180) { [r, g, b] = [0, c, x]; }
    else if (h >= 180 && h < 240) { [r, g, b] = [0, x, c]; }
    else if (h >= 240 && h < 300) { [r, g, b] = [x, 0, c]; }
    else if (h >= 300 && h < 360) { [r, g, b] = [c, 0, x]; }

    const toHex = (val: number) => {
        const hex = Math.round(val * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r + m)}${toHex(g + m)}${toHex(b + m)}`;
};


const initialAdjustments: Adjustments = { 
  brightness: 100, 
  contrast: 100, 
  saturation: 100,
  hue: 0,
  sharpness: 0,
  blur: 0
};

const ImageAdjustments: React.FC<ImageAdjustmentsProps> = ({ 
  adjustments, 
  onAdjustmentsChange, 
  disabled = false,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}) => {
  const handleReset = () => {
    onAdjustmentsChange(initialAdjustments);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onAdjustmentsChange({
      ...adjustments,
      [name]: parseFloat(value),
    });
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hex = e.target.value;
    const { h } = hexToHSL(hex);
    onAdjustmentsChange({
      ...adjustments,
      hue: h,
    });
  };
  
  // Normalize hue to be within 0-360 for HSL conversion
  const normalizedHue = (adjustments.hue % 360 + 360) % 360;
  // Use full saturation/lightness for a pure color representation in the picker
  const hueInHex = hslToHex(normalizedHue, 100, 50);

  return (
    <div className="bg-slate-700/50 p-4 rounded-lg">
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        {/* Brightness */}
        <div className="flex flex-col">
          <label htmlFor="brightness" className="text-sm font-medium text-slate-300 mb-1">Brightness</label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              id="brightness"
              name="brightness"
              min="0"
              max="200"
              value={adjustments.brightness}
              onChange={handleSliderChange}
              disabled={disabled}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{adjustments.brightness}%</span>
          </div>
        </div>

        {/* Contrast */}
        <div className="flex flex-col">
          <label htmlFor="contrast" className="text-sm font-medium text-slate-300 mb-1">Contrast</label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              id="contrast"
              name="contrast"
              min="0"
              max="200"
              value={adjustments.contrast}
              onChange={handleSliderChange}
              disabled={disabled}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{adjustments.contrast}%</span>
          </div>
        </div>

        {/* Saturation */}
        <div className="flex flex-col">
          <label htmlFor="saturation" className="text-sm font-medium text-slate-300 mb-1">Saturation</label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              id="saturation"
              name="saturation"
              min="0"
              max="200"
              value={adjustments.saturation}
              onChange={handleSliderChange}
              disabled={disabled}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{adjustments.saturation}%</span>
          </div>
        </div>
        
        {/* Sharpness */}
        <div className="flex flex-col">
          <label htmlFor="sharpness" className="text-sm font-medium text-slate-300 mb-1">Sharpness</label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              id="sharpness"
              name="sharpness"
              min="0"
              max="100"
              value={adjustments.sharpness}
              onChange={handleSliderChange}
              disabled={disabled}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{adjustments.sharpness}%</span>
          </div>
        </div>

        {/* Blur */}
        <div className="flex flex-col">
          <label htmlFor="blur" className="text-sm font-medium text-slate-300 mb-1">Blur</label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              id="blur"
              name="blur"
              min="0"
              max="10"
              step="0.1"
              value={adjustments.blur}
              onChange={handleSliderChange}
              disabled={disabled}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{adjustments.blur.toFixed(1)}px</span>
          </div>
        </div>
        
        {/* Hue */}
        <div className="flex flex-col">
          <label htmlFor="hue" className="text-sm font-medium text-slate-300 mb-1">Hue Rotate</label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              id="hue"
              name="hue"
              value={hueInHex}
              onChange={handleColorChange}
              disabled={disabled}
              className="w-10 h-10 p-0 border-2 border-slate-600 bg-transparent rounded-md cursor-pointer disabled:cursor-not-allowed"
              title="Select hue rotation"
            />
            <span className="text-xs text-slate-400 w-8 text-center">{Math.round(adjustments.hue)}°</span>
          </div>
        </div>

      </div>
       <div className="flex justify-center items-center space-x-4 mt-4 pt-4 border-t border-slate-600/50">
         <button 
           onClick={onUndo} 
           disabled={!canUndo || disabled}
           className="p-2 text-slate-300 bg-slate-600 rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
           aria-label="Undo adjustment"
         >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
         </button>
         <button 
           onClick={handleReset} 
           disabled={disabled}
           className="px-3 py-1 text-xs font-semibold text-slate-300 bg-slate-600 rounded-md hover:bg-slate-500 disabled:opacity-50 transition-colors"
         >
           Reset
         </button>
         <button 
           onClick={onRedo} 
           disabled={!canRedo || disabled}
           className="p-2 text-slate-300 bg-slate-600 rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
           aria-label="Redo adjustment"
         >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
         </button>
       </div>
    </div>
  );
};

export default ImageAdjustments;
