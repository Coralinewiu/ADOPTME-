import type { PaymentMethod } from '../types';

export interface PaymentIntentRequest {
  amountPhp: number;
  method: PaymentMethod;
  customerEmail: string;
}

export interface PaymentIntentResult {
  gateway: 'PayMongo' | 'Xendit' | 'COD';
  reference: string;
  status: 'paid_prototype' | 'cod_pending';
  note: string;
}

/**
 * Prototype Payment Gateway Service.
 *
 * Designed as an adapter boundary so production integrations with PayMongo
 * (GCash, Maya, Cards) or Xendit can replace `processPrototypePayment` cleanly.
 * Never collects or stores raw credit/debit card numbers.
 */
export async function processPrototypePayment(
  req: PaymentIntentRequest
): Promise<PaymentIntentResult> {
  // Simulated network settlement delay
  await new Promise((resolve) => setTimeout(resolve, 450));

  const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();

  if (req.method === 'COD') {
    return {
      gateway: 'COD',
      reference: `COD-PH-${suffix}`,
      status: 'cod_pending',
      note: 'Pay cash directly to courier or store counter upon handoff.',
    };
  }

  const gateway: 'PayMongo' | 'Xendit' =
    req.method === 'Maya' ? 'Xendit' : 'PayMongo';

  return {
    gateway,
    reference: `${gateway === 'PayMongo' ? 'PM' : 'XND'}-${req.method.toUpperCase()}-${suffix}`,
    status: 'paid_prototype',
    note: `Prototype ${req.method} authorization completed via ${gateway} adapter (no real charge).`,
  };
}
