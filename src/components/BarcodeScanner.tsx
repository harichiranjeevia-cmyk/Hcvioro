import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Icons } from '../constants';
import { analyzeProductImage } from '../services/aiService';

interface BarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  products?: any[];
  onAiDetect?: (result: { matchedProduct?: any; detectedDetails?: any }) => void;
}

export default function BarcodeScanner({ onScan, onClose, products = [], onAiDetect }: BarcodeScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [scanMode, setScanMode] = useState<'optical' | 'ai'>('optical');
  const scanModeRef = useRef(scanMode);

  // AI-related states
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    matchedProductId?: string | null;
    confidence: number;
    name: string;
    category: string;
    price: number;
    description: string;
    barcode: string;
  } | null>(null);

  // Drag over state for upload
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scanModeRef.current = scanMode;
  }, [scanMode]);

  useEffect(() => {
    scannerRef.current = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 30, 
        qrbox: { width: 280, height: 280 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true,
        videoConstraints: {
          facingMode: "environment",
        }
      },
      /* verbose= */ false
    );

    scannerRef.current.render(
      (decodedText) => {
        // Only trigger standard barcode scanning if we are in optical mode
        if (scanModeRef.current === 'optical') {
          onScan(decodedText);
          onClose();
          if (scannerRef.current) {
            scannerRef.current.clear().catch(err => console.error(err));
          }
        }
      },
      (error) => {
        // Noise or camera movement errors are common, skip logging to stay green
      }
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(err => console.error("Failed to clear scanner", err));
      }
    };
  }, []);

  // Capture frame from active camera stream
  const captureFrame = () => {
    try {
      const video = document.querySelector('#reader video') as HTMLVideoElement;
      if (video) {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          setCapturedImage(dataUrl);
          analyzeImagePayload(dataUrl);
        }
      } else {
        setAnalysisError("Active camera frame not detected. Please upload an image file instead.");
      }
    } catch (err) {
      console.error("Frame capture failed:", err);
      setAnalysisError("Failed to lock on camera frame. Try uploading a product photo.");
    }
  };

  // Process file upload or capture
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCapturedImage(dataUrl);
      analyzeImagePayload(dataUrl);
    };
    reader.onerror = () => {
      setAnalysisError("Failed to parse the product image.");
    };
    reader.readAsDataURL(file);
  };

  // Main analyze call to Gemini Service
  const analyzeImagePayload = async (dataUrl: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAiResult(null);

    try {
      // Extract base64 prefix details
      const matches = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        throw new Error("Invalid image representation");
      }
      const mimeType = matches[1];
      const base64Data = matches[2];

      const result = await analyzeProductImage(base64Data, mimeType, products);
      setAiResult(result);
    } catch (err: any) {
      console.error(err);
      setAnalysisError("Model synchronization failed. Please verify neural credentials.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Apply AI result callback
  const handleApplyResult = () => {
    if (!aiResult) return;

    if (aiResult.matchedProductId) {
      const match = products.find(p => p.id === aiResult.matchedProductId);
      if (match) {
        if (onAiDetect) {
          onAiDetect({ matchedProduct: match });
        } else {
          // Fallback to standard scanned text if no complex handler
          onScan(match.barcode || match.id);
        }
        onClose();
        return;
      }
    }

    // Prefill as a new product profile
    if (onAiDetect) {
      onAiDetect({ detectedDetails: aiResult });
    } else {
      // Fallback
      onScan(aiResult.barcode || aiResult.name);
    }
    onClose();
  };

  // Reset captured image to try again
  const resetAiScan = () => {
    setCapturedImage(null);
    setAiResult(null);
    setAnalysisError(null);
  };

  // Drag events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  return (
    <div className="fixed inset-0 bg-brand/70 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-brand-sidebar border border-card-border rounded-[2.5rem] overflow-hidden shadow-2xl relative my-8">
        
        {/* Header with dual tabs */}
        <div className="p-8 border-b border-card-border">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-black text-text-primary flex items-center gap-3 uppercase italic tracking-tighter">
                <Icons.Target size={24} className="text-emerald-500 animate-pulse" />
                Viora Smart Scan
              </h2>
              <p className="text-[10px] text-text-secondary font-black uppercase tracking-widest mt-1">
                Cognitive Hybrid Edge Scanner
              </p>
            </div>
            <button onClick={onClose} className="p-2 text-text-secondary hover:text-red-500 transition-colors">
              <Icons.X size={24} />
            </button>
          </div>

          {/* Tab Selector */}
          <div className="grid grid-cols-2 gap-2 bg-brand/40 p-1.5 rounded-2xl border border-card-border/60">
            <button
              onClick={() => { setScanMode('optical'); resetAiScan(); }}
              className={`flex items-center justify-center gap-2.5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                scanMode === 'optical'
                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 shadow-md'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icons.Scan size={14} />
              Optical Laser
            </button>
            <button
              onClick={() => setScanMode('ai')}
              className={`flex items-center justify-center gap-2.5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                scanMode === 'ai'
                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 shadow-md'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icons.Zap size={14} className="text-emerald-500" />
              AI Visual Identifier
            </button>
          </div>
        </div>
        
        {/* Dynamic Scan Panel */}
        <div className="p-6 bg-black/10 relative min-h-[300px] flex flex-col justify-center">
          
          {/* OPTICAL MODE OR CAMERA FEED (Always mounted for frame capture dependency) */}
          <div className={scanMode === 'optical' || (scanMode === 'ai' && !capturedImage) ? 'block' : 'hidden'}>
            <div className="relative">
              <div id="reader" className="w-full overflow-hidden rounded-3xl border-4 border-card-border bg-black/40 shadow-inner"></div>
              
              {/* Overlay frames based on modes */}
              {scanMode === 'optical' ? (
                <>
                  {/* Optical Corner Brackets */}
                  <div className="absolute inset-8 pointer-events-none z-10">
                    <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl" />
                    <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-emerald-500 rounded-tr-xl" />
                    <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-emerald-500 rounded-bl-xl" />
                    <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-emerald-500 rounded-br-xl" />
                  </div>
                  {/* Scanning Laser Line */}
                  <div className="absolute inset-x-12 top-1/2 h-1 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.8)] animate-scan-line z-20 pointer-events-none" />
                </>
              ) : (
                <>
                  {/* AI Circular Tracking Reticle */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <div className="w-52 h-52 rounded-full border-4 border-dashed border-emerald-500/40 animate-[spin_40s_linear_infinite]" />
                    <div className="absolute w-44 h-44 rounded-full border border-emerald-500/60 flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* AI CAPTURE PREVIEW / DRAG-AND-DROP ZONE */}
          {scanMode === 'ai' && (
            <div className="space-y-6">
              {capturedImage ? (
                // Captured/Uploaded Product Preview and Scanning State
                <div className="relative rounded-3xl overflow-hidden border border-card-border bg-[#0b101d] p-1 flex flex-col items-center">
                  <img 
                    src={capturedImage} 
                    alt="Captured product" 
                    className="w-full h-64 object-cover rounded-2xl"
                  />
                  
                  {/* Scanner overlay during active API request */}
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                      <div className="relative w-20 h-20 mb-6 font-sans">
                        <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20" />
                        <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-emerald-500 uppercase tracking-widest animate-pulse">
                          AI
                        </div>
                      </div>
                      
                      {/* Animated System Log Output */}
                      <div className="w-full max-w-xs p-3 bg-black/40 rounded-xl border border-emerald-500/25 font-mono text-[8px] text-emerald-400/80 text-left space-y-1 select-none">
                        <p className="animate-pulse">● ESTABLISHING INTEGRATED COGNITIVE CHANNEL...</p>
                        <p className="delay-200">● MAPPING RETAIL SPECTRUM LEDGER...</p>
                        <p className="delay-500">● RESOLVING MULTIMODAL GEMINI CLUSTER...</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // Drag & Drop placeholder underneath active video (if no preview loaded)
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
                    isDragging 
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400 scale-[0.98]'
                      : 'border-card-border bg-brand/30 text-text-secondary hover:border-emerald-500/50 hover:bg-emerald-500/5'
                  }`}
                >
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef}
                    onChange={handleFileChange} 
                    className="hidden" 
                  />
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 bg-brand/50 rounded-2xl border border-card-border/60">
                      <Icons.Plus size={20} className="text-emerald-500" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#eceff4] block">
                        Drag Product Image Here
                      </span>
                      <span className="text-[9px] text-[#8fbcbb] uppercase tracking-wide mt-1 block">
                        Or click to upload snapshot manually
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons for AI Identification */}
              <div className="flex gap-3">
                {!capturedImage ? (
                  <button
                    onClick={captureFrame}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-[#030711] py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                  >
                    <Icons.Target size={16} />
                    Analyze Camera Frame
                  </button>
                ) : (
                  <button
                    disabled={isAnalyzing}
                    onClick={resetAiScan}
                    className="flex-1 bg-brand-sidebar border border-card-border hover:bg-red-500/10 hover:border-red-500/30 text-text-primary hover:text-red-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
                  >
                    <Icons.RefreshCcw size={14} />
                    Reset & Retake
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ANALYSIS ERROR INDICATOR */}
          {analysisError && (
            <div className="mt-4 p-4 rounded-2xl border border-red-500/20 bg-red-500/5 flex items-center gap-3 text-red-400">
              <Icons.AlertCircle size={20} className="shrink-0" />
              <div className="text-[10px] font-black uppercase tracking-widest">
                {analysisError}
              </div>
            </div>
          )}

          {/* SMART AI LOOKUP RESULTS VIEW */}
          {aiResult && (
            <div className="mt-6 border border-card-border/80 bg-brand/30 rounded-3xl p-6 space-y-5 animate-fade-in divide-y divide-[#1b253b]/40">
              
              {/* Top Summary Block */}
              <div className="pb-4 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 uppercase tracking-widest">
                      Matched confidence: {(aiResult.confidence * 100).toFixed(0)}%
                    </span>
                    {aiResult.matchedProductId ? (
                      <span className="text-[8px] font-bold px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-400 uppercase tracking-widest">
                        Linked Product
                      </span>
                    ) : (
                      <span className="text-[8px] font-bold px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-400 uppercase tracking-widest">
                        New Product Proposal
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-text-primary uppercase tracking-tight mt-2.5 italic">
                    {aiResult.name}
                  </h3>
                  <p className="text-[9px] text-text-secondary uppercase tracking-widest font-black mt-1">
                    Category: {aiResult.category}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-bold text-text-secondary uppercase tracking-widest block">Suggested Price</span>
                  <span className="text-lg font-black text-emerald-400 italic">₹{aiResult.price.toFixed(2)}</span>
                </div>
              </div>

              {/* Description Block */}
              <div className="py-4 space-y-2">
                <span className="text-[8px] font-bold text-text-secondary uppercase tracking-widest block">AI Physical Specs / Description</span>
                <p className="text-[10px] text-[#bfdddb] leading-relaxed font-semibold italic">
                  "{aiResult.description}"
                </p>
                {aiResult.barcode && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[8px] font-bold text-text-secondary uppercase tracking-widest">OCR Code:</span>
                    <span className="text-[9px] font-mono text-emerald-400 font-bold bg-[#0f192b] px-1.5 py-0.5 rounded border border-emerald-500/20">{aiResult.barcode}</span>
                  </div>
                )}
              </div>

              {/* Matching Actions */}
              <div className="pt-4 flex gap-3">
                <button
                  onClick={handleApplyResult}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-[#030711] py-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
                >
                  <Icons.CheckCircle size={14} />
                  {aiResult.matchedProductId ? 'Add to Transaction' : 'Load into Workspace'}
                </button>
              </div>
            </div>
          )}

        </div>
        
        {/* Footer info line */}
        <div className="p-8 text-center bg-brand/35 text-text-secondary text-[10px] font-black uppercase tracking-widest italic border-t border-card-border/60">
          {scanMode === 'optical' 
            ? 'Position the identifier within the frame for instant sync.'
            : 'Capture active frame or upload a photo to invoke neural match.'
          }
        </div>
      </div>
    </div>
  );
}
