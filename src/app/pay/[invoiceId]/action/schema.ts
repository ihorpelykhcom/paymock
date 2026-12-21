import { z } from 'zod';

export const checkoutActionSchema = z.object({
  action: z.enum(['success', 'failure', 'expired', 'processing']),
});

export type CheckoutAction = z.infer<typeof checkoutActionSchema>['action'];
