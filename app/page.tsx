'use client';

import { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Upload, Image as ImageIcon, Sparkles, Download, Loader2, RefreshCcw, Wand2 } from 'lucide-react';

export default function Page() {
  const [originalImage, setOriginalImage] = useState<{ url: string; base64: string; mimeType: string } | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Remove the background and place the product on a clean white backdrop with a soft shadow.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      setOriginalImage({
        url: result,
        base64,
        mimeType: file.type,
      });
      setEditedImage(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!originalImage || !prompt) return;

    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: originalImage.base64,
                mimeType: originalImage.mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          setEditedImage(imageUrl);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        setError("The model didn't return an image. Please try a different prompt.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while generating the image.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!editedImage) return;
    const a = document.createElement('a');
    a.href = editedImage;
    a.download = 'edited-product-photo.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-indigo-100">
      <header className="border-b border-neutral-200 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Product Photo Magic</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 mb-4">
            Clean up product photos in seconds.
          </h2>
          <p className="text-lg text-neutral-600">
            Upload a photo, type what you want to change, and let AI do the heavy lifting. Remove backgrounds, fix lighting, or add a studio backdrop.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left Column: Input */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-1 shadow-sm border border-neutral-200">
              <div 
                className={`relative border-2 border-dashed rounded-xl overflow-hidden transition-colors ${originalImage ? 'border-transparent' : 'border-neutral-300 hover:border-indigo-400 bg-neutral-50'}`}
                style={{ aspectRatio: '4/3' }}
              >
                {originalImage ? (
                  <>
                    <img src={originalImage.url} alt="Original" className="w-full h-full object-contain bg-neutral-100" />
                    <button
                      onClick={() => { setOriginalImage(null); setEditedImage(null); }}
                      className="absolute top-4 right-4 bg-white/90 backdrop-blur text-neutral-700 p-2 rounded-full shadow-sm hover:bg-white transition-colors"
                    >
                      <RefreshCcw className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-4">
                      <Upload className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-neutral-900 mb-1">Upload product photo</h3>
                    <p className="text-sm text-neutral-500 max-w-xs">Drag and drop or click to browse. High resolution images work best.</p>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200">
              <label htmlFor="prompt" className="block text-sm font-medium text-neutral-700 mb-2">
                Editing Instructions
              </label>
              <textarea
                id="prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., Remove the background and place the product on a clean white backdrop with a soft shadow."
                className="w-full rounded-xl border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 resize-none p-3 border text-neutral-900"
              />
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleGenerate}
                  disabled={!originalImage || !prompt || isGenerating}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full sm:w-auto"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Generate Magic
                    </>
                  )}
                </button>
              </div>
              {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="bg-white rounded-2xl p-1 shadow-sm border border-neutral-200 h-full min-h-[400px] flex flex-col">
            <div className="relative flex-1 rounded-xl overflow-hidden bg-neutral-100 flex items-center justify-center" style={{ minHeight: '400px' }}>
              {isGenerating ? (
                <div className="flex flex-col items-center text-neutral-400">
                  <Loader2 className="w-10 h-10 animate-spin mb-4 text-indigo-600" />
                  <p className="text-sm font-medium animate-pulse">Applying magic...</p>
                </div>
              ) : editedImage ? (
                <img src={editedImage} alt="Edited" className="w-full h-full object-contain" />
              ) : (
                <div className="flex flex-col items-center text-neutral-400">
                  <ImageIcon className="w-12 h-12 mb-3 opacity-50" />
                  <p className="text-sm font-medium">Your edited photo will appear here</p>
                </div>
              )}
            </div>
            
            {editedImage && (
              <div className="p-4 border-t border-neutral-100 flex justify-end">
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Result
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
