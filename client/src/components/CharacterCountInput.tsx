import { forwardRef } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface CharacterCountInputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> {
  maxLength: number;
  value: string;
  label: string;
  error?: string;
  multiline?: boolean;
  rows?: number;
}

export const CharacterCountInput = forwardRef<HTMLInputElement | HTMLTextAreaElement, CharacterCountInputProps>(
  ({ maxLength, value, label, error, multiline = false, rows, className, ...props }, ref) => {
    const currentLength = value?.length || 0;
    const isNearLimit = currentLength >= maxLength * 0.9;
    
    const fieldId = `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
    const errorId = `${fieldId}-error`;

    const Component = multiline ? Textarea : Input;
    const componentProps = multiline ? { rows, className: cn("resize-y", className) } : { className };

    return (
      <div className="space-y-1">
        <label htmlFor={fieldId} className="block text-sm font-semibold uppercase tracking-wide text-foreground">
          {label}
        </label>
        <Component
          id={fieldId}
          ref={ref as any}
          value={value}
          maxLength={maxLength}
          placeholder={label}
          aria-required="true"
          aria-describedby={error ? errorId : undefined}
          data-testid={`input-${label.toLowerCase().replace(/\s+/g, '-')}`}
          className={cn(
            "h-12 px-4 border-2 rounded-md transition-colors duration-150",
            error && "border-destructive",
            componentProps.className
          )}
          {...props}
        />
        <div className="flex justify-between items-center mt-1">
          <div className="h-4">
            {error && (
              <p id={errorId} className="text-xs text-destructive transition-all duration-200" data-testid={`error-${label.toLowerCase().replace(/\s+/g, '-')}`}>
                {error}
              </p>
            )}
          </div>
          <p className={cn(
            "text-xs font-mono transition-colors",
            isNearLimit ? "text-destructive font-medium" : "text-muted-foreground"
          )}>
            {currentLength} of {maxLength} Character Limit
          </p>
        </div>
      </div>
    );
  }
);

CharacterCountInput.displayName = "CharacterCountInput";
