import { useState, useEffect, useRef, useCallback } from 'react';
import { HomePage } from './components/HomePage';
import { UploadSection } from './components/UploadSection';
import { AnalysisResults } from './components/AnalysisResults';
import { InspirationGallery } from './components/InspirationGallery';
import { InstructionsView } from './components/InstructionsView';
import { LayerEditor } from './components/LayerEditor';
import { CardFinalization } from './components/CardFinalization';
import { analyzeImage } from './services/analyzeImage';
import type { View, Design, Layer, AnalysisResult, CardData, PersistedState } from './types';

// ─── design catalogue (same list as InspirationGallery) ───────────────────────
import { Heart, Flower2, Star, Cake, Gift, Sun, Moon, Cloud, TreePine, Sparkles, Music } from 'lucide-react';

const DESIGNS: Design[] = [
  { id: 1,  name: 'Hearts',       icon: Heart,    color: 'text-red-400',    bgColor: 'bg-red-50'    },
  { id: 2,  name: 'Flowers',      icon: Flower2,  color: 'text-pink-400',   bgColor: 'bg-pink-50'   },
  { id: 3,  name: 'Stars',        icon: Star,     color: 'text-yellow-400', bgColor: 'bg-yellow-50' },
  { id: 4,  name: 'Birthday Cake',icon: Cake,     color: 'text-purple-400', bgColor: 'bg-purple-50' },
  { id: 5,  name: 'Gift Box',     icon: Gift,     color: 'text-blue-400',   bgColor: 'bg-blue-50'   },
  { id: 6,  name: 'Sun',          icon: Sun,      color: 'text-orange-400', bgColor: 'bg-orange-50' },
  { id: 7,  name: 'Moon',         icon: Moon,     color: 'text-indigo-400', bgColor: 'bg-indigo-50' },
  { id: 8,  name: 'Clouds',       icon: Cloud,    color: 'text-sky-400',    bgColor: 'bg-sky-50'    },
  { id: 9,  name: 'Trees',        icon: TreePine, color: 'text-green-400',  bgColor: 'bg-green-50'  },
  { id: 10, name: 'Sparkles',     icon: Sparkles, color: 'text-yellow-300', bgColor: 'bg-yellow-50' },
  { id: 11, name: 'Music Notes',  icon: Music,    color: 'text-violet-400', bgColor: 'bg-violet-50' },
  { id: 12, name: 'Hearts Stack', icon: Heart,    color: 'text-rose-400',   bgColor: 'bg-rose-50'   },
];

const STORAGE_KEY = 'crease_canvas_state';
const DEFAULT_CARD: CardData = { background: '#fef9ef', foreground: '#1a1a1a', text: 'Happy Birthday!', subtext: 'Wishing you a wonderful day' };

function loadSavedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedState;
  } catch {
    return {};
  }
}

// ─── component ────────────────────────────────────────────────────────────────

export default function App() {
  const saved = loadSavedState();

  const [currentView, setCurrentView]       = useState<View>('home');
  const [uploadedImage, setUploadedImage]   = useState<string | null>(saved.uploadedImage ?? null);
  const [analysisData, setAnalysisData]     = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing]       = useState(false);
  const [selectedDesign, setSelectedDesign] = useState<Design | null>(
    saved.selectedDesignId != null
      ? (DESIGNS.find(d => d.id === saved.selectedDesignId) ?? null)
      : null
  );
  const [layers, setLayers]     = useState<Layer[]>(saved.layers ?? []);
  const [cardData, setCardData] = useState<CardData>(saved.cardData ?? DEFAULT_CARD);

  // ── debounced localStorage save ──────────────────────────────────────────────
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistState = useCallback((patch: Partial<PersistedState>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        const current = loadSavedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...patch }));
      } catch { /* quota exceeded — silently ignore */ }
    }, 800);
  }, []);

  // Save whenever relevant state changes
  useEffect(() => {
    persistState({ uploadedImage, selectedDesignId: selectedDesign?.id ?? null, layers, cardData });
  }, [uploadedImage, selectedDesign, layers, cardData, persistState]);

  // ── handlers ─────────────────────────────────────────────────────────────────

  const handleImageUpload = async (imageUrl: string) => {
    setUploadedImage(imageUrl);
    setIsAnalyzing(true);
    try {
      const result = await analyzeImage(imageUrl);
      setAnalysisData(result);
    } catch {
      // Fallback palette on analysis failure
      setAnalysisData({ colors: ['#f87171', '#60a5fa', '#4ade80'], complexity: 'Medium', style: 'Illustrated design', suggestedUses: ['Birthday Card', 'Thank You Card', 'Greeting Card'] });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setUploadedImage(null);
    setAnalysisData(null);
    setIsAnalyzing(false);
    setSelectedDesign(null);
    setLayers([]);
    setCardData(DEFAULT_CARD);
    localStorage.removeItem(STORAGE_KEY);
    setCurrentView('home');
  };

  const handleNavigate = (view: View) => setCurrentView(view);

  const handleDesignSelect = (design: Design) => {
    setSelectedDesign(design);
    setCurrentView('instructions');
  };

  const handleProceedToLayers = () => setCurrentView('layers');

  const handleLayersChange = (updated: Layer[]) => setLayers(updated);

  const handleFinalize = (updated: Layer[]) => {
    setLayers(updated);
    setCurrentView('finalization');
  };

  // ── render ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-white">

      {currentView === 'home' && (
        <HomePage
          onNavigate={handleNavigate}
          onImageCaptured={async (dataUrl) => {
            setUploadedImage(dataUrl);
            setCurrentView('upload');
            setIsAnalyzing(true);
            try {
              const result = await analyzeImage(dataUrl);
              setAnalysisData(result);
            } catch {
              setAnalysisData({ colors: ['#f87171', '#60a5fa', '#4ade80'], complexity: 'Medium', style: 'Illustrated design', suggestedUses: ['Birthday Card', 'Thank You Card', 'Greeting Card'] });
            } finally {
              setIsAnalyzing(false);
            }
          }}
        />
      )}

      {currentView === 'upload' && (
        <div>
          <header className="border-b border-gray-200 px-8 py-6">
            <div className="max-w-7xl mx-auto">
              <button
                onClick={handleReset}
                className="text-4xl font-serif tracking-wide text-gray-900 hover:opacity-80 transition-opacity"
              >
                Crease and Canvas
              </button>
              <p className="text-gray-600 mt-2">Transform your drawings into pop-up cards</p>
            </div>
          </header>
          <main className="max-w-7xl mx-auto px-8 py-12">
            {!uploadedImage ? (
              <UploadSection onImageUpload={handleImageUpload} />
            ) : (
              <AnalysisResults
                imageUrl={uploadedImage}
                analysisData={analysisData}
                isAnalyzing={isAnalyzing}
                onReset={handleReset}
                onProceed={handleProceedToLayers}
              />
            )}
          </main>
        </div>
      )}

      {currentView === 'inspiration' && (
        <InspirationGallery onNavigate={handleNavigate} onDesignSelect={handleDesignSelect} />
      )}

      {currentView === 'instructions' && selectedDesign && (
        <InstructionsView design={selectedDesign} onNavigate={handleNavigate} />
      )}

      {currentView === 'layers' && (
        <LayerEditor
          design={selectedDesign}
          uploadedImage={uploadedImage ?? undefined}
          initialLayers={layers.length > 0 ? layers : undefined}
          onNavigate={handleNavigate}
          onLayersChange={handleLayersChange}
          onFinalize={handleFinalize}
        />
      )}

      {currentView === 'finalization' && (
        <CardFinalization
          layers={layers}
          uploadedImage={uploadedImage ?? undefined}
          cardData={cardData}
          onCardDataChange={setCardData}
          onNavigate={handleNavigate}
        />
      )}

    </div>
  );
}
