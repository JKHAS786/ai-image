import React, { useState, useCallback, useRef } from 'react';
import { generateImage, editImage } from './services/geminiService';
import Spinner from './components/Spinner';
import ImagePlaceholder from './components/ImagePlaceholder';
import PromptSuggestions from './components/PromptSuggestions';
import ImageAdjustments, { Adjustments } from './components/ImageAdjustments';

// --- ICONS ---
interface IconProps {
  className?: string;
}
// Aspect Ratio Icons
const SquareIcon: React.FC<IconProps> = ({ className }) => <svg viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M3 3h18v18H3z"></path></svg>;
const LandscapeIcon: React.FC<IconProps> = ({ className }) => <svg viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2z"></path></svg>;
const PortraitIcon: React.FC<IconProps> = ({ className }) => <svg viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M18 4H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2z"></path></svg>;

// Quality Icons
const StandardQualityIcon: React.FC<IconProps> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.613.049.841.86.413 1.263l-4.21 3.634a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.21-3.634c-.428-.403-.2-1.214.413-1.263l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
  </svg>
);
const HighQualityIcon: React.FC<IconProps> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" clipRule="evenodd" />
    </svg>
);
const RefreshIcon: React.FC<IconProps> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 11.664 0M6.812 6.812a8.25 8.25 0 0 1 11.664 0m0 0 3.181-3.183m-3.181 3.183h-4.992" />
  </svg>
);
const DownloadIcon: React.FC<IconProps> = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>;
const VariationsIcon: React.FC<IconProps> = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>;


// --- CONFIGS, TYPES & HELPERS ---
type Mode = 'create' | 'edit';

interface AdjustmentHistory {
  past: Adjustments[];
  present: Adjustments;
  future: Adjustments[];
}

interface LastUsedPrompt {
  prompt: string;
  negativePrompt: string;
  aspectRatio: string;
}

const initialAdjustments: Adjustments = { brightness: 100, contrast: 100, saturation: 100, hue: 0, sharpness: 0, blur: 0 };
const initialAdjustmentHistory: AdjustmentHistory = {
  past: [],
  present: initialAdjustments,
  future: [],
};

const aspectRatios = [
  { value: '1:1', label: 'Square', icon: SquareIcon },
  { value: '16:9', label: 'Landscape', icon: LandscapeIcon },
  { value: '9:16', label: 'Portrait', icon: PortraitIcon },
];

const qualities = [
    { value: 'standard', label: 'Standard', icon: StandardQualityIcon },
    { value: 'high', label: 'High', icon: HighQualityIcon },
];

const aspectRatioContainerClasses: { [key: string]: string } = {
  '1:1': 'aspect-square max-w-lg',
  '16:9': 'aspect-video max-w-3xl',
  '9:16': 'aspect-[9/16] max-w-sm',
};

const parseErrorMessage = (message: string): string => {
  try {
    const jsonMatch = message.match(/\{.*\}/s);
    if (jsonMatch && jsonMatch[0]) {
      const errorDetails = JSON.parse(jsonMatch[0]);
      if (errorDetails.error) {
        const { code, message: apiMessage, status } = errorDetails.error;
        if (status === 'RESOURCE_EXHAUSTED' || code === 429) {
          return "You've exceeded your API usage quota. Please check your plan and billing details, or try again later. For more information, visit ai.google.dev/gemini-api/docs/billing.";
        }
        return `API Error: ${apiMessage || 'An unknown API error occurred.'} (Status: ${status || 'unknown'})`;
      }
    }
  } catch (e) {
    // Ignore parsing errors and fall back to the original message.
  }
  return message;
};

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('create');
  const [prompt, setPrompt] = useState<string>('');
  const [negativePrompt, setNegativePrompt] = useState<string>('');
  const [showNegativePrompt, setShowNegativePrompt] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [quality, setQuality] = useState<string>('standard');
  const [sourceImage, setSourceImage] = useState<{ data: string; mimeType: string; url: string } | null>(null);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [variations, setVariations] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [adjustmentHistory, setAdjustmentHistory] = useState<AdjustmentHistory>(initialAdjustmentHistory);
  const [lastUsedPrompt, setLastUsedPrompt] = useState<LastUsedPrompt | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = (newMode: Mode) => {
    setMode(newMode);
    setPrompt('');
    setNegativePrompt('');
    setSourceImage(null);
    setMainImage(null);
    setVariations([]);
    setError(null);
    setAdjustmentHistory(initialAdjustmentHistory);
    setLastUsedPrompt(null);
  };
  
  const handleClearAll = useCallback(() => {
    setPrompt('');
    setNegativePrompt('');
    setShowNegativePrompt(false);
    setSourceImage(null);
    setMainImage(null);
    setVariations([]);
    setError(null);
    setAdjustmentHistory(initialAdjustmentHistory);
    setLastUsedPrompt(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = ""; // Clear the file input selection
    }
  }, []);
  
  const applyFiltersToImage = (
    imageUrl: string,
    mimeType: string
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const currentAdjustments = adjustmentHistory.present;
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
          const effectiveContrast = currentAdjustments.contrast + currentAdjustments.sharpness;
          ctx.filter = `brightness(${currentAdjustments.brightness}%) contrast(${effectiveContrast}%) saturate(${currentAdjustments.saturation}%) hue-rotate(${currentAdjustments.hue}deg) blur(${currentAdjustments.blur}px)`;
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL(mimeType);
          const base64Data = dataUrl.substring(dataUrl.indexOf(',') + 1);
          resolve(base64Data);
        } else {
          reject(new Error('Could not get canvas context'));
        }
      };
      img.onerror = (err) => {
        reject(err);
      };
      img.src = imageUrl;
    });
  };

  const handleAdjustmentsChange = (newAdjustments: Adjustments) => {
    setAdjustmentHistory(current => {
      if (JSON.stringify(newAdjustments) === JSON.stringify(current.present)) {
        return current;
      }
      const newPast = [...current.past, current.present];
      return {
        past: newPast,
        present: newAdjustments,
        future: [],
      };
    });
  };

  const handleUndo = useCallback(() => {
    setAdjustmentHistory(current => {
      if (current.past.length === 0) return current;
      const previous = current.past[current.past.length - 1];
      const newPast = current.past.slice(0, current.past.length - 1);
      return {
        past: newPast,
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setAdjustmentHistory(current => {
      if (current.future.length === 0) return current;
      const next = current.future[0];
      const newFuture = current.future.slice(1);
      return {
        past: [...current.past, current.present],
        present: next,
        future: newFuture,
      };
    });
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isLoading) return;
    if (mode === 'edit' && !sourceImage) {
        setError('Please upload an image to edit.');
        return;
    }

    setIsLoading(true);
    setError(null);
    setMainImage(null);
    setVariations([]);
    setLastUsedPrompt(null);

    try {
      if (mode === 'create') {
        let finalPrompt = prompt.trim();
        if (quality === 'high' && !finalPrompt.toLowerCase().includes('high quality')) {
          finalPrompt += ', 4k, ultra realistic, high detail, masterpiece';
        }
        const currentNegativePrompt = negativePrompt.trim();
        const images = await generateImage(finalPrompt, aspectRatio, currentNegativePrompt);
        if (images && images.length > 0) {
          setMainImage(images[0]);
          setLastUsedPrompt({ prompt: finalPrompt, negativePrompt: currentNegativePrompt, aspectRatio });
        } else {
            setError('The model did not return an image. Please try a different prompt.');
        }
      } else if (mode === 'edit' && sourceImage) {
        const adjustedImageBase64 = await applyFiltersToImage(sourceImage.url, sourceImage.mimeType);
        const imageBytes = await editImage(prompt.trim(), adjustedImageBase64, sourceImage.mimeType);
        if (imageBytes) {
            setMainImage(imageBytes);
        } else {
            setError('The model did not return an image. Please try a different prompt.');
        }
      }
    } catch (err) {
      const rawErrorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(parseErrorMessage(rawErrorMessage));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [prompt, isLoading, aspectRatio, quality, negativePrompt, mode, sourceImage, adjustmentHistory.present]);

  const handleGenerateVariations = useCallback(async () => {
    if (!lastUsedPrompt || !mainImage || isLoading) {
      if (!lastUsedPrompt) {
        setError("Please generate an image first before creating variations.");
      }
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
        const newVariations = await generateImage(lastUsedPrompt.prompt, lastUsedPrompt.aspectRatio, lastUsedPrompt.negativePrompt, 4);

        if (newVariations && newVariations.length > 0) {
            setVariations(newVariations);
            setMainImage(newVariations[0]);
        } else {
            setError('Could not generate variations. Please try again.');
        }
    } catch (err) {
        const rawErrorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(parseErrorMessage(rawErrorMessage));
        console.error(err);
    } finally {
        setIsLoading(false);
    }
  }, [mainImage, isLoading, lastUsedPrompt]);
  
  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  };

  const handleNegativePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNegativePrompt(e.target.value);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(prev => {
        if (!prev.trim()) return suggestion;
        if (prev.trim().endsWith(',')) return `${prev} ${suggestion}`;
        return `${prev}, ${suggestion}`;
    });
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const mimeType = result.substring(5, result.indexOf(';'));
        const base64Data = result.substring(result.indexOf(',') + 1);
        setSourceImage({ data: base64Data, mimeType, url: result });
        setMainImage(null);
        setVariations([]);
        setError(null);
        setAdjustmentHistory(initialAdjustmentHistory);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleDownload = () => {
    if (!mainImage) return;
    const link = document.createElement('a');
    link.href = `data:image/jpeg;base64,${mainImage}`;
    link.download = `${prompt.slice(0, 20).replace(/\s+/g, '_') || 'generated_image'}.jpeg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const containerClass = mode === 'create' ? aspectRatioContainerClasses[aspectRatio] : 'aspect-video max-w-3xl';

  const displaySrc = mainImage 
    ? `data:image/jpeg;base64,${mainImage}` 
    : (mode === 'edit' && sourceImage) 
    ? sourceImage.url 
    : null;
    
  const imageStyle = (mode === 'edit' && sourceImage && !mainImage) ? {
      filter: `brightness(${adjustmentHistory.present.brightness}%) contrast(${adjustmentHistory.present.contrast + adjustmentHistory.present.sharpness}%) saturate(${adjustmentHistory.present.saturation}%) hue-rotate(${adjustmentHistory.present.hue}deg) blur(${adjustmentHistory.present.blur}px)`
  } : {};

  const canClear = !!(prompt.trim() || negativePrompt.trim() || mainImage || sourceImage || variations.length > 0 || error);

  return (
    <div className="flex flex-col lg:flex-row min-h-screen lg:h-screen bg-slate-900 font-sans lg:overflow-hidden">
      {/* Left Panel: Image Canvas */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 relative">
        <div className="flex flex-col items-center justify-center w-full h-full">
            <div className={`w-full ${containerClass} bg-slate-800/30 rounded-xl shadow-2xl flex items-center justify-center border border-slate-700 transition-all duration-300 ease-in-out`}>
            {isLoading && <Spinner />}
            {!isLoading && error && (
                <div className="text-center text-red-400 p-4 max-w-md animate-fade-in">
                <p className="font-bold mb-2">An Error Occurred</p>
                <p className="text-sm">{error}</p>
                </div>
            )}
            {!isLoading && !error && displaySrc && (
                <img
                key={displaySrc}
                src={displaySrc}
                alt={mode === 'edit' && !mainImage ? "Image to be edited" : "Generated by AI"}
                className="object-contain w-full h-full rounded-lg animate-fade-in"
                style={imageStyle}
                />
            )}
            {!isLoading && !error && !displaySrc && (
                <div key={mode} className="animate-fade-in">
                {mode === 'create' ? <ImagePlaceholder /> : (
                    <div className="text-center p-8">
                        <h3 className="font-semibold text-lg text-slate-300">Edit Mode</h3>
                        <p className="text-sm text-slate-500 mt-1">Upload an image in the control panel to start editing.</p>
                    </div>
                )}
                </div>
            )}
            </div>

            {variations.length > 0 && !isLoading && (
                <div className="w-full max-w-lg lg:max-w-3xl mt-4">
                    <p className="text-sm text-slate-400 text-center mb-2">Variations (click to select)</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {variations.map((variation, index) => (
                            <div key={index} className="aspect-square cursor-pointer" onClick={() => setMainImage(variation)}>
                                <img 
                                    src={`data:image/jpeg;base64,${variation}`}
                                    alt={`Variation ${index + 1}`}
                                    className={`w-full h-full object-cover rounded-md transition-all duration-200 ${mainImage === variation ? 'ring-4 ring-indigo-500' : 'ring-2 ring-transparent hover:ring-indigo-500'}`}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
      </main>

      {/* Right Panel: Controls */}
      <aside className="w-full lg:w-96 bg-slate-800/50 backdrop-blur-sm border-t lg:border-t-0 lg:border-l border-slate-700 flex flex-col">
        <div className="flex-grow px-6 pt-6 pb-28 lg:p-6 lg:overflow-y-auto custom-scrollbar space-y-6">
          <header className="text-center">
            <h1 className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">
              AI Image Generator
            </h1>
            <p className="text-xs text-slate-400 mt-1">Powered by Imagen 4 & Gemini 2.5 Flash Image</p>
          </header>

          <div className="bg-slate-700/50 rounded-lg p-1 flex space-x-1" role="tablist">
              <button onClick={() => resetState('create')} role="tab" aria-selected={mode === 'create'} className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${mode === 'create' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700'}`}>Create</button>
              <button onClick={() => resetState('edit')} role="tab" aria-selected={mode === 'edit'} className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${mode === 'edit' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700'}`}>Edit</button>
          </div>

          {mode === 'create' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2 text-center" id="aspect-ratio-label">Aspect Ratio</label>
                <div className="grid grid-cols-3 gap-3" role="group" aria-labelledby="aspect-ratio-label">
                    {aspectRatios.map((ratio) => {
                        const Icon = ratio.icon;
                        return (
                          <button
                              key={ratio.value}
                              onClick={() => setAspectRatio(ratio.value)}
                              disabled={isLoading}
                              aria-pressed={aspectRatio === ratio.value}
                              className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 focus-visible:ring-indigo-500 ${
                                  aspectRatio === ratio.value
                                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-500'
                                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                              <Icon className="w-6 h-6" />
                              <span className="mt-1.5 text-xs font-semibold uppercase tracking-wider">{ratio.label}</span>
                          </button>
                        );
                    })}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2 text-center" id="quality-label">Quality</label>
                <div className="grid grid-cols-2 gap-3" role="group" aria-labelledby="quality-label">
                    {qualities.map((q) => {
                        const Icon = q.icon;
                        return (
                          <button
                              key={q.value}
                              onClick={() => setQuality(q.value)}
                              disabled={isLoading}
                              aria-pressed={quality === q.value}
                              className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 focus-visible:ring-indigo-500 ${
                                  quality === q.value
                                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-500'
                                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                              <Icon className="w-6 h-6" />
                              <span className="mt-1.5 text-xs font-semibold uppercase tracking-wider">{q.label}</span>
                          </button>
                        );
                    })}
                </div>
              </div>
            </div>
          )}
          
          {mode === 'edit' && (
             <div className="animate-fade-in">
                {!sourceImage ? (
                    <div className="text-center border-2 border-dashed border-slate-600 rounded-lg p-8">
                        <button onClick={() => fileInputRef.current?.click()} className="bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-3 px-6 rounded-lg transition-colors">
                            Upload Image
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                        <p className="text-xs text-slate-500 mt-2">Upload an image to start editing.</p>
                    </div>
                ) : (
                    <ImageAdjustments 
                        adjustments={adjustmentHistory.present} 
                        onAdjustmentsChange={handleAdjustmentsChange} 
                        disabled={isLoading}
                        onUndo={handleUndo}
                        onRedo={handleRedo}
                        canUndo={adjustmentHistory.past.length > 0}
                        canRedo={adjustmentHistory.future.length > 0}
                    />
                )}
             </div>
          )}
          
          <div className="space-y-3">
            <div>
              <label htmlFor="prompt-input" className="text-sm font-semibold text-slate-300 mb-2 block">Prompt</label>
              <textarea
                id="prompt-input"
                value={prompt}
                onChange={handlePromptChange}
                onKeyDown={handleKeyDown}
                placeholder={mode === 'create' ? "Describe the image to create..." : "Describe the edits to make..."}
                className="w-full bg-slate-700/80 text-white placeholder-slate-400 p-3 rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:outline-none transition duration-200"
                rows={3}
                disabled={isLoading}
                aria-label="Image prompt"
              />
            </div>

            <div className="text-right">
                <button onClick={() => setShowNegativePrompt(!showNegativePrompt)} className="text-xs text-slate-400 hover:text-indigo-400 font-medium transition-colors">
                    {showNegativePrompt ? 'Hide' : 'Show'} Negative Prompt
                </button>
            </div>
            {showNegativePrompt && (
                <textarea
                  value={negativePrompt}
                  onChange={handleNegativePromptChange}
                  placeholder="e.g., 'blurry, text, watermark'"
                  className="w-full bg-slate-700/80 text-white placeholder-slate-400 p-2 rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:outline-none transition duration-200 animate-fade-in"
                  rows={2}
                  disabled={isLoading}
                  aria-label="Negative prompt"
                />
            )}
             <PromptSuggestions onSelect={handleSuggestionClick} disabled={isLoading} />
          </div>
        </div>

        <div className="sticky bottom-0 lg:static p-4 border-t border-slate-700 bg-slate-800/95 backdrop-blur-md lg:bg-slate-800/70 lg:backdrop-blur-sm z-10">
            {mainImage && !isLoading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <button onClick={handleDownload} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                        <DownloadIcon className="w-5 h-5" />
                        <span>Download</span>
                    </button>
                    {mode === 'create' && (
                        <button onClick={handleGenerateVariations} className="flex items-center justify-center space-x-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                           <VariationsIcon className="w-5 h-5" />
                           <span>Variations</span>
                        </button>
                    )}
                </div>
            )}
          <div className="flex items-stretch space-x-2">
            <button
              onClick={handleClearAll}
              disabled={isLoading || !canClear}
              className="bg-slate-600 text-white p-3 rounded-lg flex items-center justify-center hover:bg-slate-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
              aria-label="Reset inputs and image"
              title="Reset inputs and image"
            >
                <RefreshIcon className="h-5 w-5" />
            </button>
            <button
              onClick={handleGenerate}
              disabled={isLoading || !prompt.trim() || (mode === 'edit' && !sourceImage)}
              className="flex-grow bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-500 disabled:cursor-not-allowed transition-colors"
              aria-label="Generate image"
            >
              {isLoading ? (
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <span>Generate</span>
              )}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default App;