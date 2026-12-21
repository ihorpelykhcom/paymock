'use client';

import { CheckCircle2, ShieldCheck, X, XCircle } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { InvoiceRecord } from '@/shared/types/models';
import { formatCurrencyAmount } from '@/shared/utils/cn';

interface DemoCheckoutModalProps {
  invoice: InvoiceRecord;
  onSimulate: (invoiceId: string, outcome: 'success' | 'failure', reason?: string) => void;
  onClose: () => void;
}

export function DemoCheckoutModal({ invoice, onSimulate, onClose }: DemoCheckoutModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-emerald-500" />
            <span className="text-sm font-semibold">PayMock Demo Checkout</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 p-4">
            <div>
              <div className="text-xs font-medium text-foreground">
                {invoice.destination || 'Оплата замовлення'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                {invoice.reference || invoice.id}
              </div>
            </div>
            <div className="text-base font-bold tabular-nums">
              {formatCurrencyAmount(invoice.amount, invoice.ccy)}
            </div>
          </div>
          <div className="space-y-2.5">
            <Button
              className="w-full justify-between bg-emerald-600 text-white hover:bg-emerald-500"
              onClick={() => {
                onSimulate(invoice.id, 'success');
                onClose();
              }}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4" />
                Симулювати успішну оплату
              </span>
              <span className="font-mono text-[11px] opacity-85">•••• 3333</span>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-between border-rose-500/30 text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
              onClick={() => {
                onSimulate(invoice.id, 'failure', 'Insufficient funds (code 51)');
                onClose();
              }}
            >
              <span className="flex items-center gap-2">
                <XCircle className="size-4" />
                Симулювати відхилення (код 51)
              </span>
              <span className="font-mono text-[11px] opacity-85">•••• 0000</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
