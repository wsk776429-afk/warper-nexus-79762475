import { useState, useRef } from "react";
import { ImageIcon, Upload, Download, Trash2, Wand2, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePhotoEnhance } from "@/hooks/usePhotoEnhance";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ENHANCEMENT_MODES = {
  auto: {
    label: "Auto Enhance",
    description: "AI analyzes and applies best enhancements",
    prompt: "",
  },
  portrait: {
    label: "Portrait",
    description: "Face enhancement, skin smoothing, eye clarity",
    prompt: "Enhance this portrait photo: improve skin texture naturally, enhance eye clarity and color, add subtle face lighting, smooth imperfections while keeping natural look, improve hair detail.",
  },
  landscape: {
    label: "Landscape",
    description: "Vibrant colors, HDR effect, clarity",
    prompt: "Enhance this landscape photo: boost color vibrancy, add HDR-like dynamic range, enhance sky details, improve clarity and sharpness, make colors pop while keeping natural appearance.",
  },
  lowlight: {
    label: "Low Light",
    description: "Brighten, reduce noise, recover details",
    prompt: "Enhance this low-light photo: significantly brighten the image, reduce noise and grain, recover shadow details, improve color accuracy, sharpen while maintaining smooth appearance.",
  },
  restore: {
    label: "Photo Restore",
    description: "Fix old/damaged photos",
    prompt: "Restore this old or damaged photo: remove scratches and damage, reduce grain, improve color if faded, enhance clarity, fix artifacts while preserving original character and memories.",
  },
  hdr: {
    label: "HDR Effect",
    description: "High dynamic range, dramatic look",
    prompt: "Apply HDR enhancement: expand dynamic range, enhance both shadows and highlights, boost local contrast, add dramatic depth while keeping image natural and not over-processed.",
  },
};

type EnhancementMode = keyof typeof ENHANCEMENT_MODES;

const PhotoEnhance = () => {
  const {
    photos,
    isProcessing,
    enhancePhoto,
    removePhoto,
    downloadPhoto,
    clearAll,
  } = usePhotoEnhance();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [mode, setMode] = useState<EnhancementMode>("auto");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setPendingFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleEnhance = async () => {
    if (!pendingFile) return;
    const finalPrompt = customPrompt.trim() || ENHANCEMENT_MODES[mode].prompt;
    await enhancePhoto(pendingFile, finalPrompt);
    setPendingFile(null);
    setCustomPrompt("");
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border bg-muted/30">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Photo Enhance
          </h2>
          {photos.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Upload Area */}
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
            isDragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/jpg"
            className="hidden"
            onChange={handleFileChange}
          />
          {pendingFile ? (
            <div className="space-y-2">
              <img
                src={URL.createObjectURL(pendingFile)}
                alt="Preview"
                className="max-h-32 mx-auto rounded-lg"
              />
              <p className="text-sm text-foreground">{pendingFile.name}</p>
            </div>
          ) : (
            <>
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Drop image here or click to upload
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPG, PNG, WebP • Max 5MB
              </p>
            </>
          )}
        </div>

        {/* Enhancement Options */}
        {pendingFile && (
          <div className="mt-3 space-y-3">
            {/* Mode Selection */}
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Enhancement Mode</label>
              <Select value={mode} onValueChange={(v) => setMode(v as EnhancementMode)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ENHANCEMENT_MODES).map(([key, { label, description }]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex flex-col">
                        <span>{label}</span>
                        <span className="text-xs text-muted-foreground">{description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom Prompt */}
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Custom Instructions (optional)</label>
              <Input
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="E.g., Make colors more vibrant..."
                className="w-full"
              />
            </div>

            <Button
              className="w-full gap-2"
              onClick={handleEnhance}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              {isProcessing ? "Enhancing..." : `Enhance with ${ENHANCEMENT_MODES[mode].label}`}
            </Button>
          </div>
        )}
      </div>

      {/* Photo List */}
      <div className="flex-1 overflow-y-auto p-4">
        {photos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <p className="text-muted-foreground text-sm">No photos enhanced yet</p>
            <p className="text-muted-foreground text-xs mt-1">
              Upload a photo to enhance it with AI
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="bg-secondary rounded-lg p-3"
              >
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Original</p>
                    <img
                      src={photo.originalUrl}
                      alt="Original"
                      className="w-full aspect-square object-cover rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Enhanced</p>
                    {photo.status === "processing" ? (
                      <div className="w-full aspect-square bg-muted rounded-lg flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    ) : photo.status === "error" ? (
                      <div className="w-full aspect-square bg-destructive/10 rounded-lg flex items-center justify-center">
                        <p className="text-xs text-destructive">Error</p>
                      </div>
                    ) : photo.enhancedUrl ? (
                      <img
                        src={photo.enhancedUrl}
                        alt="Enhanced"
                        className="w-full aspect-square object-cover rounded-lg"
                      />
                    ) : null}
                  </div>
                </div>
                {photo.prompt && (
                  <p className="text-xs text-muted-foreground truncate mb-2">
                    {photo.prompt}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1"
                    onClick={() => downloadPhoto(photo, "original")}
                  >
                    <Download className="w-3 h-3" />
                    Original
                  </Button>
                  {photo.enhancedUrl && (
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 gap-1"
                      onClick={() => downloadPhoto(photo, "enhanced")}
                    >
                      <Download className="w-3 h-3" />
                      Enhanced
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => removePhoto(photo.id)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PhotoEnhance;
