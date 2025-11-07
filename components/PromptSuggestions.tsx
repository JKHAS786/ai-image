import React from 'react';

interface PromptSuggestionsProps {
  onSelect: (suggestion: string) => void;
  disabled?: boolean;
}

const suggestionsData = [
  {
    category: 'Quality',
    suggestions: ['Highly detailed', '4K', 'Photorealistic', 'Masterpiece', 'Sharp focus'],
  },
  {
    category: 'Style',
    suggestions: ['Cinematic', 'Concept art', 'Anime', 'Low poly', 'Pixel art'],
  },
  {
    category: 'Lighting',
    suggestions: ['Volumetric lighting', 'God rays', 'Golden hour', 'Studio lighting', 'Neon'],
  },
  {
    category: 'Artistic Mediums',
    suggestions: ['Oil painting', 'Watercolor', 'Charcoal sketch', 'Graphite pencil drawing', 'Colored pencil art', 'Hyperrealistic drawing', 'Sculpture', 'Illustration', 'Photograph', '3D render'],
  },
  {
    category: 'Mood/Atmosphere',
    suggestions: ['Mysterious', 'Joyful', 'Serene', 'Chaotic', 'Dreamlike', 'Eerie'],
  },
];

const PromptSuggestions: React.FC<PromptSuggestionsProps> = ({ onSelect, disabled = false }) => {
  return (
    <div className="space-y-2 pt-2">
      {suggestionsData.map((group) => (
        <div key={group.category}>
          <p className="text-xs font-semibold text-slate-400 mb-1.5 px-1">{group.category}</p>
          <div className="flex flex-wrap gap-2">
            {group.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => onSelect(suggestion)}
                disabled={disabled}
                className="px-3 py-1.5 text-sm font-medium text-indigo-300 bg-slate-600/50 rounded-full hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                + {suggestion}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PromptSuggestions;