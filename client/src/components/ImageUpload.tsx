import { useCallback, useState, useRef } from "react";
import { Upload, X, CheckCircle2, Crop as CropIcon, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface ImageUploadProps {
  label: string;
  subtitle: string;
  required?: boolean;
  dimensions: { width: number; height: number };
  onFileSelect: (file: File | null) => void;
  error?: string;
  testId: string;
}

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
) {
  return centerCrop(
    makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  );
}

export function ImageUpload({ 
  label, 
  subtitle, 
  required = false, 
  dimensions, 
  onFileSelect,
  error,
  testId 
}: ImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string>("");
  
  // Crop modal state
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<Crop>();
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const aspect = dimensions.width / dimensions.height;

  const validateImage = useCallback((file: File): Promise<{ isValid: boolean; error?: string; needsCrop?: boolean }> => {
    return new Promise((resolve) => {
      if (!file.type.match(/^image\/(png|jpeg|jpg)$/)) {
        resolve({ isValid: false, error: "Only PNG and JPG images are allowed" });
        return;
      }

      const img = new Image();
      img.onload = () => {
        const isValid = img.width === dimensions.width && img.height === dimensions.height;
        if (!isValid) {
          // Image needs to be cropped/resized
          resolve({ 
            isValid: false, 
            needsCrop: true,
            error: `Image is ${img.width}×${img.height}px. You can crop/resize it to ${dimensions.width}×${dimensions.height}px` 
          });
        } else {
          resolve({ isValid: true });
        }
      };
      img.onerror = () => resolve({ isValid: false, error: "Failed to load image" });
      img.src = URL.createObjectURL(file);
    });
  }, [dimensions]);

  const handleFile = async (file: File) => {
    const validation = await validateImage(file);
    
    if (validation.needsCrop) {
      // Show crop modal
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result as string);
        setOriginalFile(file);
        setShowCropModal(true);
      };
      reader.readAsDataURL(file);
      return;
    }
    
    if (!validation.isValid) {
      setValidationError(validation.error || "Invalid image");
      setPreview(null);
      setFileName("");
      onFileSelect(null);
      return;
    }

    // Image is perfect size
    setValidationError("");
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    onFileSelect(file);
  };

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    setCrop(centerAspectCrop(width, height, aspect));
  };

  const generateCroppedImage = async () => {
    if (!completedCrop || !imgRef.current || !canvasRef.current || !originalFile) {
      return;
    }

    const image = imgRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // Set canvas to target dimensions
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      dimensions.width,
      dimensions.height
    );

    // Convert canvas to blob then to File
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        const croppedFile = new File(
          [blob], 
          originalFile.name, 
          { type: originalFile.type }
        );
        
        // Set preview and pass to parent
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
          setFileName(croppedFile.name);
          onFileSelect(croppedFile);
          setShowCropModal(false);
          setValidationError("");
        };
        reader.readAsDataURL(croppedFile);
      },
      originalFile.type,
      0.95
    );
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    setFileName("");
    setValidationError("");
    onFileSelect(null);
  };

  return (
    <>
      <div className="space-y-2">
        <label className="block text-sm font-semibold uppercase tracking-wide text-foreground">
          {label} {!required && <span className="text-muted-foreground font-normal">(Optional)</span>}
        </label>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
        
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          className={cn(
            "relative border-2 border-dashed rounded-md transition-colors min-h-48 flex items-center justify-center",
            isDragging && "border-primary bg-primary/5",
            error && "border-destructive",
            !error && !isDragging && "border-border"
          )}
          data-testid={testId}
        >
          {preview ? (
            <div className="relative p-6 w-full">
              <div className="flex flex-col items-center gap-4">
                <img 
                  src={preview} 
                  alt="Preview" 
                  className={cn(
                    "rounded-md object-cover border border-border",
                    dimensions.width === dimensions.height ? "h-32 w-32" : "h-32 w-auto max-w-full"
                  )}
                />
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-muted-foreground">{fileName}</span>
                  <span className="text-xs text-muted-foreground">
                    ({dimensions.width}×{dimensions.height}px)
                  </span>
                </div>
              </div>
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="absolute top-2 right-2"
                onClick={handleRemove}
                data-testid={`${testId}-remove`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <label className="cursor-pointer p-6 flex flex-col items-center gap-4 w-full">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                <Upload className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {dimensions.width} × {dimensions.height} pixels, PNG or JPG
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Images with different dimensions can be cropped/resized
                </p>
              </div>
              <input
                type="file"
                accept=".png,.jpg,.jpeg"
                onChange={handleChange}
                className="hidden"
                data-testid={`${testId}-input`}
              />
            </label>
          )}
        </div>
        
        {(error || validationError) && (
          <p className="text-xs text-destructive transition-all duration-200" data-testid={`${testId}-error`}>
            {error || validationError}
          </p>
        )}
      </div>

      {/* Crop Modal */}
      <Dialog open={showCropModal} onOpenChange={setShowCropModal}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CropIcon className="h-5 w-5" />
              Crop & Resize Image
            </DialogTitle>
            <DialogDescription>
              Adjust the crop area to match the required {dimensions.width}×{dimensions.height} pixel dimensions.
              The image will be automatically resized to fit.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {imageToCrop && (
              <div className="flex justify-center bg-muted/30 rounded-md p-3">
                <ReactCrop
                  crop={crop}
                  onChange={(c) => setCrop(c)}
                  onComplete={(c) => setCompletedCrop(c)}
                  aspect={aspect}
                  className="max-w-full"
                >
                  <img
                    ref={imgRef}
                    alt="Crop preview"
                    src={imageToCrop}
                    onLoad={onImageLoad}
                    className="max-h-[40vh] w-auto"
                  />
                </ReactCrop>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
              <RotateCw className="h-4 w-4" />
              <span>Drag the corners to adjust the crop area. The final image will be {dimensions.width}×{dimensions.height}px.</span>
            </div>

            {/* Hidden canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowCropModal(false);
                setImageToCrop(null);
                setOriginalFile(null);
              }}
              data-testid={`${testId}-crop-cancel`}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={generateCroppedImage}
              disabled={!completedCrop}
              data-testid={`${testId}-crop-confirm`}
            >
              <CropIcon className="mr-2 h-4 w-4" />
              Apply Crop & Resize
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
