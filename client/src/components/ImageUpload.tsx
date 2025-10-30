import { useCallback, useState } from "react";
import { Upload, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  label: string;
  subtitle: string;
  required?: boolean;
  dimensions: { width: number; height: number };
  onFileSelect: (file: File | null) => void;
  error?: string;
  testId: string;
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

  const validateImage = useCallback((file: File): Promise<{ isValid: boolean; error?: string }> => {
    return new Promise((resolve) => {
      if (!file.type.match(/^image\/(png|jpeg|jpg)$/)) {
        resolve({ isValid: false, error: "Only PNG and JPG images are allowed" });
        return;
      }

      const img = new Image();
      img.onload = () => {
        const isValid = img.width === dimensions.width && img.height === dimensions.height;
        if (!isValid) {
          resolve({ 
            isValid: false, 
            error: `Image must be exactly ${dimensions.width}×${dimensions.height} pixels (received ${img.width}×${img.height})` 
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
    if (!validation.isValid) {
      setValidationError(validation.error || "Invalid image");
      setPreview(null);
      setFileName("");
      onFileSelect(null);
      return;
    }

    setValidationError("");
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    onFileSelect(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    setFileName("");
    onFileSelect(null);
  };

  return (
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
                  "rounded-md object-cover",
                  dimensions.width === dimensions.height ? "h-32 w-32" : "h-32 w-auto max-w-full"
                )}
              />
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-muted-foreground">{fileName}</span>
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
  );
}
