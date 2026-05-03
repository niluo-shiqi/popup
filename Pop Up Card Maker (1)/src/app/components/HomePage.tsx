import { Upload, ScanLine, Search, RefreshCw } from 'lucide-react';
import { useRef } from 'react';
import type { View } from '../types';

interface HomePageProps {
  onNavigate: (view: View) => void;
  onImageCaptured?: (dataUrl: string) => void;
}

const STORAGE_KEY = 'crease_canvas_state';

function getSavedThumbnail(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    return typeof state.uploadedImage === 'string' ? state.uploadedImage : null;
  } catch {
    return null;
  }
}

export function HomePage({ onNavigate, onImageCaptured }: HomePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedThumb   = getSavedThumbnail();

  const handleCapturedFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      if (onImageCaptured) {
        onImageCaptured(dataUrl);
      }
      onNavigate('upload');
    };
    reader.readAsDataURL(file);
  };

  const options = [
    {
      icon: Upload,
      label: 'Upload Document',
      bgColor: 'bg-pink-100',
      action: () => onNavigate('upload'),
    },
    {
      icon: ScanLine,
      label: 'Scan Document',
      bgColor: 'bg-lime-100',
      action: () => fileInputRef.current?.click(),
    },
    {
      icon: Search,
      label: 'Search for Inspiration',
      bgColor: 'bg-blue-100',
      action: () => onNavigate('inspiration'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gray-50">
      {/* Hidden camera / file input for "Scan Document" */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleCapturedFile}
      />

      <div className="max-w-4xl w-full bg-white rounded-3xl shadow-2xl p-12 border-4 border-gray-900">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-serif mb-3">
            <span className="text-gray-900">Crease &amp; </span>
            <span className="inline-block">
              <span className="text-purple-500">C</span>
              <span className="text-orange-400">a</span>
              <span className="text-yellow-400">n</span>
              <span className="text-green-400">v</span>
              <span className="text-blue-400">a</span>
              <span className="text-red-400">s</span>
            </span>
          </h1>
          <p className="text-blue-600 text-lg">
            A one stop shop for all your pop-up card needs!
          </p>
        </div>

        {/* Question */}
        <h2 className="text-3xl font-serif text-center mb-10 text-gray-900">
          How would you like to begin?
        </h2>

        {/* Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {options.map((option, idx) => (
            <button
              key={idx}
              onClick={option.action}
              className="flex flex-col items-center gap-4 p-8 rounded-2xl border-3 border-gray-900 hover:shadow-xl transition-all duration-200 hover:scale-105"
            >
              <div className={`${option.bgColor} p-8 rounded-2xl border-3 border-gray-900`}>
                <option.icon className="w-16 h-16 text-gray-900 stroke-[2.5]" />
              </div>
              <span className="font-medium text-gray-900 text-center">
                {option.label}
              </span>
            </button>
          ))}
        </div>

        {/* My Cards (resume in-progress card) */}
        {savedThumb && (
          <div className="mt-12 pt-10 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Resume Your Last Card</h3>
            <div className="flex items-center gap-4">
              <div className="w-24 h-16 rounded-lg overflow-hidden border-2 border-gray-200 flex-shrink-0 bg-gray-50">
                <img
                  src={savedThumb}
                  alt="Saved card design"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500 mb-2">
                  You have an unfinished card. Pick up where you left off.
                </p>
                <button
                  onClick={() => onNavigate('layers')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Continue editing
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
