import { ArrowLeft, Layers, Trash2, Plus, Square, Box } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Card3DViewer } from './Card3DViewer';
import type { PopupLayer3D } from './Card3DViewer';
import type { Design, Layer } from '../types';

// ─── helpers ──────────────────────────────────────────────────────────────────

function tailwindColorToHex(colorClass: string): string {
  const map: Record<string, string> = {
    'text-red-400':    '#f87171',
    'text-pink-400':   '#f472b6',
    'text-yellow-400': '#facc15',
    'text-purple-400': '#c084fc',
    'text-blue-400':   '#60a5fa',
    'text-orange-400': '#fb923c',
    'text-indigo-400': '#818cf8',
    'text-sky-400':    '#38bdf8',
    'text-green-400':  '#4ade80',
    'text-yellow-300': '#fde047',
    'text-violet-400': '#a78bfa',
    'text-rose-400':   '#fb7185',
  };
  return map[colorClass] ?? '#6366f1';
}

/** Convert a mouse event's client position to canvas pixel coordinates. */
function clientToCanvas(
  e: React.MouseEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width  / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left)  * scaleX,
    y: (e.clientY - rect.top)   * scaleY,
  };
}

/** Clip the canvas to a closed lasso path and return a base64 PNG of the bounding box. */
function clipToPng(
  sourceCanvas: HTMLCanvasElement,
  path: { x: number; y: number }[],
): string {
  if (path.length < 3) return '';
  const xs = path.map(p => p.x);
  const ys = path.map(p => p.y);
  const x0 = Math.floor(Math.min(...xs));
  const y0 = Math.floor(Math.min(...ys));
  const w  = Math.ceil(Math.max(...xs)) - x0;
  const h  = Math.ceil(Math.max(...ys)) - y0;
  if (w <= 0 || h <= 0) return '';

  const out = document.createElement('canvas');
  out.width  = w;
  out.height = h;
  const ctx = out.getContext('2d')!;

  // Clip to lasso shape (offset into local coordinates)
  ctx.beginPath();
  ctx.moveTo(path[0].x - x0, path[0].y - y0);
  path.forEach(p => ctx.lineTo(p.x - x0, p.y - y0));
  ctx.closePath();
  ctx.clip();

  // Draw the source canvas region
  ctx.drawImage(sourceCanvas, -x0, -y0);
  return out.toDataURL('image/png');
}

// ─── component ────────────────────────────────────────────────────────────────

interface LayerEditorProps {
  design: Design | null;
  uploadedImage?: string;
  initialLayers?: Layer[];
  onNavigate: (view: 'home' | 'upload' | 'inspiration' | 'instructions' | 'layers' | 'finalization') => void;
  onLayersChange?: (layers: Layer[]) => void;
  onFinalize?: (layers: Layer[]) => void;
}

const CANVAS_W = 1200;
const CANVAS_H = 420;

export function LayerEditor({
  design,
  uploadedImage,
  initialLayers,
  onNavigate,
  onLayersChange,
  onFinalize,
}: LayerEditorProps) {
  const initialColor = design ? tailwindColorToHex(design.color) : '#6366f1';

  const makeDefaultLayer = (): Layer => ({
    id: 1,
    name: 'Base Layer',
    depth: 50,
    height: 65,
    width: 70,
    opacity: 100,
    color: initialColor,
    selected: false,
  });

  const [layers, setLayers] = useState<Layer[]>(
    initialLayers && initialLayers.length > 0 ? initialLayers : [makeDefaultLayer()],
  );
  const [activeTool, setActiveTool]   = useState<'lasso' | null>(null);
  const [isDrawing, setIsDrawing]     = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);

  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const bgImageRef  = useRef<HTMLImageElement | null>(null);

  // Notify parent whenever layers change
  useEffect(() => {
    onLayersChange?.(layers);
  }, [layers, onLayersChange]);

  // Pre-load uploaded image into a ref so drawCanvas can use it synchronously
  useEffect(() => {
    if (!uploadedImage) { bgImageRef.current = null; return; }
    const img = new Image();
    img.onload = () => { bgImageRef.current = img; drawCanvas(); };
    img.src = uploadedImage;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadedImage]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Uploaded image (contain-fit)
    const img = bgImageRef.current;
    if (img) {
      const scale = Math.min(CANVAS_W / img.naturalWidth, CANVAS_H / img.naturalHeight);
      const dw = img.naturalWidth  * scale;
      const dh = img.naturalHeight * scale;
      const dx = (CANVAS_W - dw) / 2;
      const dy = (CANVAS_H - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      // Placeholder text
      ctx.fillStyle = '#9ca3af';
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        design ? `${design.name} Design` : 'Upload an image to get started',
        CANVAS_W / 2,
        CANVAS_H / 2,
      );
    }

    // Draw committed lasso paths (selected layer highlight)
    layers.forEach(layer => {
      if (layer.selected && layer.path && layer.path.length > 2) {
        ctx.save();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(layer.path[0].x, layer.path[0].y);
        layer.path.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    });

    // In-progress lasso path
    if (currentPath.length > 0 && activeTool === 'lasso') {
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(currentPath[0].x, currentPath[0].y);
      currentPath.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();
      ctx.restore();
    }
  }, [layers, currentPath, activeTool, design]);

  useEffect(() => { drawCanvas(); }, [drawCanvas]);

  // ── canvas mouse handlers ─────────────────────────────────────────────────

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'lasso' || !canvasRef.current) return;
    setIsDrawing(true);
    setCurrentPath([clientToCanvas(e, canvasRef.current)]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || activeTool !== 'lasso' || !canvasRef.current) return;
    setCurrentPath(prev => [...prev, clientToCanvas(e, canvasRef.current!)]);
  };

  const handleMouseUp = () => {
    if (!isDrawing || activeTool !== 'lasso') return;
    setIsDrawing(false);

    if (currentPath.length > 3 && canvasRef.current) {
      const imageData = clipToPng(canvasRef.current, currentPath);
      const maxId = Math.max(...layers.map(l => l.id), 0);
      const newLayer: Layer = {
        id: maxId + 1,
        name: `Layer ${maxId + 1}`,
        depth: Math.min(85, layers.length * 18 + 15),
        height: 60,
        width: 55,
        opacity: 100,
        color: `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`,
        selected: true,
        path: [...currentPath],
        imageData: imageData || undefined,
      };
      setLayers(prev => [...prev.map(l => ({ ...l, selected: false })), newLayer]);
    }

    setCurrentPath([]);
    setActiveTool(null);
  };

  // ── layer CRUD ────────────────────────────────────────────────────────────

  const updateLayer = (id: number, updates: Partial<Layer>) =>
    setLayers(prev => prev.map(l => (l.id === id ? { ...l, ...updates } : l)));

  const deleteLayer = (id: number) => {
    if (layers.length === 1) return;
    setLayers(prev => prev.filter(l => l.id !== id));
  };

  const selectLayer = (id: number) =>
    setLayers(prev => prev.map(l => ({ ...l, selected: l.id === id })));

  const addLayer = () => {
    const maxId = Math.max(...layers.map(l => l.id), 0);
    setLayers(prev => [
      ...prev,
      {
        id: maxId + 1,
        name: `Layer ${maxId + 1}`,
        depth: Math.min(85, prev.length * 18 + 15),
        height: 55,
        width: 50,
        opacity: 100,
        color: `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`,
        selected: false,
      },
    ]);
  };

  const handleFinalize = () => {
    if (onFinalize) {
      onFinalize(layers);
    } else {
      onNavigate('finalization');
    }
  };

  // ── 3D layer data ─────────────────────────────────────────────────────────

  const layers3D: PopupLayer3D[] = layers.map(l => ({
    id: l.id,
    depth:  l.depth,
    color:  l.color,
    width:  l.width,
    height: l.height,
  }));

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => onNavigate('home')}
            className="text-4xl font-serif tracking-wide text-gray-900 hover:opacity-80 transition-opacity mb-2"
          >
            Crease and Canvas
          </button>
          <p className="text-gray-600">Edit your pop-up layers and preview the card in 3D</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-10 space-y-8">
        <Button variant="ghost" onClick={() => onNavigate(design ? 'instructions' : 'upload')} className="-ml-3">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {design ? 'Back to Instructions' : 'Back to Upload'}
        </Button>

        {/* ── Design Canvas ── */}
        <section>
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Design Canvas</h2>
              <Button
                variant={activeTool === 'lasso' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTool(activeTool === 'lasso' ? null : 'lasso')}
              >
                <Square className="w-4 h-4 mr-2" />
                Lasso Tool
              </Button>
            </div>
            <div className="bg-white border-2 border-gray-300 rounded-lg overflow-hidden">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                className="w-full"
                style={{ cursor: activeTool === 'lasso' ? 'crosshair' : 'default' }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              />
            </div>
            <p className="text-sm text-gray-500 mt-3">
              {activeTool === 'lasso'
                ? 'Draw around an element to capture it as a new layer'
                : 'Click "Lasso Tool" to select parts of your design and assign them to layers'}
            </p>
          </Card>
        </section>

        {/* ── Layers strip ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              Layers
              <span className="text-sm font-normal text-gray-500 ml-1">
                — adjust depth, height &amp; width to shape the 3D preview
              </span>
            </h2>
            <Button variant="outline" size="sm" onClick={addLayer}>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Layer
            </Button>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2">
            {layers.map((layer, idx) => (
              <div
                key={layer.id}
                onClick={() => selectLayer(layer.id)}
                className={`flex-shrink-0 w-64 rounded-xl border-2 p-4 cursor-pointer transition-all bg-white ${
                  layer.selected
                    ? 'border-blue-500 shadow-md shadow-blue-100'
                    : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                }`}
              >
                {/* Name + delete */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0 border border-gray-300"
                      style={{ backgroundColor: layer.color }}
                    />
                    <Input
                      value={layer.name}
                      onChange={e => updateLayer(layer.id, { name: e.target.value })}
                      className="text-sm font-semibold border-0 p-0 h-auto focus-visible:ring-0 min-w-0"
                      onClick={e => e.stopPropagation()}
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="flex-shrink-0 h-7 w-7 p-0"
                    disabled={layers.length === 1}
                    onClick={e => { e.stopPropagation(); deleteLayer(layer.id); }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </Button>
                </div>

                {/* Lasso thumbnail */}
                {layer.imageData && (
                  <div className="mb-3 rounded overflow-hidden border border-gray-200 bg-gray-50 h-16 flex items-center justify-center">
                    <img
                      src={layer.imageData}
                      alt={`${layer.name} thumbnail`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                )}

                {/* Color picker */}
                <div className="flex gap-2 mb-3" onClick={e => e.stopPropagation()}>
                  <input
                    type="color"
                    value={layer.color}
                    onChange={e => updateLayer(layer.id, { color: e.target.value })}
                    className="w-10 h-8 rounded cursor-pointer border border-gray-200 p-0.5 flex-shrink-0"
                  />
                  <Input
                    value={layer.color}
                    onChange={e => updateLayer(layer.id, { color: e.target.value })}
                    className="flex-1 text-xs font-mono h-8"
                  />
                </div>

                {/* Sliders */}
                <div className="space-y-3" onClick={e => e.stopPropagation()}>
                  <div>
                    <Label className="text-xs text-gray-500 flex justify-between">
                      <span>Z-Depth</span>
                      <span className="font-medium text-gray-700">{layer.depth}%</span>
                    </Label>
                    <Slider
                      value={[layer.depth]}
                      onValueChange={([v]) => updateLayer(layer.id, { depth: v })}
                      min={0} max={100} step={5}
                      className="mt-1"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                      <span>front</span><span>back</span>
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs text-gray-500 flex justify-between">
                      <span>Popup Height</span>
                      <span className="font-medium text-gray-700">{layer.height}%</span>
                    </Label>
                    <Slider
                      value={[layer.height]}
                      onValueChange={([v]) => updateLayer(layer.id, { height: v })}
                      min={5} max={100} step={5}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-gray-500 flex justify-between">
                      <span>Popup Width</span>
                      <span className="font-medium text-gray-700">{layer.width}%</span>
                    </Label>
                    <Slider
                      value={[layer.width]}
                      onValueChange={([v]) => updateLayer(layer.id, { width: v })}
                      min={5} max={100} step={5}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-gray-500 flex justify-between">
                      <span>Opacity</span>
                      <span className="font-medium text-gray-700">{layer.opacity}%</span>
                    </Label>
                    <Slider
                      value={[layer.opacity]}
                      onValueChange={([v]) => updateLayer(layer.id, { opacity: v })}
                      min={0} max={100} step={5}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="mt-3 text-center">
                  <span className="text-xs text-gray-400">Layer {idx + 1}</span>
                </div>
              </div>
            ))}

            {/* Ghost add-layer card */}
            <button
              onClick={addLayer}
              className="flex-shrink-0 w-32 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-colors bg-white"
            >
              <Plus className="w-6 h-6" />
              <span className="text-xs font-medium">Add Layer</span>
            </button>
          </div>
        </section>

        {/* ── 3D Preview ── */}
        <section>
          <div className="flex items-center gap-3 mb-3">
            <Box className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">3D Preview</h2>
            <span className="text-sm text-gray-500">
              Card opened at 90° — updates live as you adjust sliders
            </span>
          </div>

          <Card3DViewer layers={layers3D} />

          <p className="text-xs text-gray-400 mt-2.5 text-center">
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </p>
        </section>

        {/* ── Generate button ── */}
        <div className="flex justify-center pb-8">
          <Button size="lg" className="px-16 text-base" onClick={handleFinalize}>
            Generate Final Card
          </Button>
        </div>
      </main>
    </div>
  );
}
