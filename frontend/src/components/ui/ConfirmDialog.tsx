import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-4">
        <div
          className={`p-3 rounded-xl shrink-0 ${
            danger ? 'bg-rose-500/15 text-rose-400' : 'bg-lime-400/15 text-[#b4f82b]'
          }`}
        >
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 bg-slate-800/80 hover:bg-slate-800 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            danger
              ? 'bg-rose-500 hover:bg-rose-600 text-white'
              : 'bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

