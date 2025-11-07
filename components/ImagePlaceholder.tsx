
import React from 'react';

const ImagePlaceholder: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center text-slate-500 text-center p-4">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-16 w-16 mb-4 text-slate-600"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <h3 className="font-semibold text-lg text-slate-400">Your Image Will Appear Here</h3>
      <p className="text-sm mt-1">
        Use the controls on the right to generate an image.
      </p>
    </div>
  );
};

export default ImagePlaceholder;