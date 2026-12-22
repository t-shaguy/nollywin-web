/**
 * Confirm Dialog Component
 * Modal dialog for confirming actions with customizable buttons
 */

import { X } from "lucide-react";
import { Button } from "./button";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmVariant?: "gradient" | "outline" | "ghost" | "secondary" | "danger";
  loading?: boolean;
  confirmDisabled?: boolean;
  cancelIsPrimary?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  confirmVariant = "gradient",
  loading = false,
  confirmDisabled = false,
  cancelIsPrimary = false,
}: ConfirmDialogProps) {
  if (!open) return null;

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-card border border-border rounded-lg shadow-lg w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4">
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <div className="flex flex-col [@media(min-width:480px)]:flex-row items-stretch [@media(min-width:480px)]:items-center justify-end gap-2">
            <Button
              variant={cancelIsPrimary ? confirmVariant : "outline"}
              onClick={handleCancel}
              disabled={loading}
              className="min-w-0 w-full [@media(min-width:480px)]:w-auto"
            >
              <span className="break-words hyphens-auto text-center leading-tight py-0.5">{cancelText}</span>
            </Button>
            <Button
              variant={cancelIsPrimary ? "outline" : confirmVariant}
              onClick={onConfirm}
              disabled={loading || confirmDisabled}
              className="min-w-0 w-full [@media(min-width:480px)]:w-auto"
            >
              <span className="break-words hyphens-auto text-center leading-tight py-0.5">{loading ? "Processing..." : confirmText}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
