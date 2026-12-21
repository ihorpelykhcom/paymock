import type { CancelItem, InvoiceStatus } from '@/shared/types/acquiring';

export interface RefundPlanOk {
  ok: true;
  refundAmount: number;
  refundedTotalBefore: number;
  refundedTotalAfter: number;
  remainingBefore: number;
  finalAmount: number;
  isFullRefund: boolean;
  nextStatus: InvoiceStatus;
}

export interface RefundPlanError {
  ok: false;
  errCode: 'INVALID_AMOUNT' | 'ALREADY_REFUNDED';
  errText: string;
}

export type RefundPlan = RefundPlanOk | RefundPlanError;

export function parseCancelList(raw: string | null | undefined): CancelItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CancelItem[]) : [];
  } catch {
    return [];
  }
}

export function sumRefundedAmount(cancelList: CancelItem[]): number {
  let total = 0;
  for (const item of cancelList) {
    if (item.status === 'success' && typeof item.amount === 'number' && item.amount > 0) {
      total += item.amount;
    }
  }
  return total;
}

export function computeRefundPlan(
  invoiceAmount: number,
  existingCancelList: CancelItem[],
  requestedAmount?: number
): RefundPlan {
  const refundedTotalBefore = sumRefundedAmount(existingCancelList);
  const remainingBefore = Math.max(0, invoiceAmount - refundedTotalBefore);

  if (remainingBefore <= 0) {
    return {
      ok: false,
      errCode: 'ALREADY_REFUNDED',
      errText: 'invoice has already been fully refunded',
    };
  }

  const refundAmount = requestedAmount === undefined ? remainingBefore : requestedAmount;

  if (!Number.isInteger(refundAmount) || refundAmount <= 0) {
    return {
      ok: false,
      errCode: 'INVALID_AMOUNT',
      errText: 'refund amount must be a positive integer',
    };
  }

  if (refundAmount > remainingBefore) {
    return {
      ok: false,
      errCode: 'INVALID_AMOUNT',
      errText: `refund amount (${refundAmount}) exceeds remaining refundable amount (${remainingBefore})`,
    };
  }

  const refundedTotalAfter = refundedTotalBefore + refundAmount;
  const finalAmount = invoiceAmount - refundedTotalAfter;
  const isFullRefund = finalAmount === 0;

  return {
    ok: true,
    refundAmount,
    refundedTotalBefore,
    refundedTotalAfter,
    remainingBefore,
    finalAmount,
    isFullRefund,
    nextStatus: isFullRefund ? 'reversed' : 'success',
  };
}
