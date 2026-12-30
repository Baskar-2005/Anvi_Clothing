// Provider-independent payment abstraction layer.
// Intentionally deferred: no live payment gateway is activated in this phase.
// Connect Razorpay, Cashfree, or Stripe by implementing PaymentProviderAdapter without changing checkout or order logic.

import crypto from 'node:crypto';

export type PaymentProviderName = 'none' | 'manual' | 'razorpay' | 'cashfree' | 'stripe';

export interface CreatePaymentIntentInput {
  orderId: number;
  orderNumber: string;
  amount: number;
  currency: string;
  customerEmail: string;
  idempotencyKey: string;
}

export interface PaymentIntentResult {
  provider: PaymentProviderName;
  providerPaymentId: string;
  status: 'NOT_INITIATED' | 'PENDING' | 'FAILED';
  clientPayload: Record<string, unknown>;
  message: string;
}

export interface VerifyPaymentInput {
  providerPaymentId: string;
  orderNumber: string;
  signature?: string;
  payload?: Record<string, unknown>;
}

export interface VerifyPaymentResult {
  verified: boolean;
  status: 'PENDING' | 'VERIFIED' | 'FAILED';
  transactionReference: string;
  reason?: string;
}

export interface WebhookResult {
  accepted: boolean;
  eventType: string;
  providerPaymentId: string;
  status: 'PENDING' | 'VERIFIED' | 'FAILED' | 'REFUNDED';
  idempotentReplay: boolean;
}

export interface RefundInput {
  providerPaymentId: string;
  amount: number;
  reason: string;
}

export interface RefundResult {
  accepted: boolean;
  refundReference: string;
  status: 'PENDING' | 'REFUNDED' | 'FAILED';
  message: string;
}

export interface PaymentProviderAdapter {
  readonly name: PaymentProviderName;
  readonly isConfigured: boolean;
  createPaymentIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>;
  handleWebhook(rawBody: string, signatureHeader: string): Promise<WebhookResult>;
  refundPayment(input: RefundInput): Promise<RefundResult>;
  getPaymentStatus(providerPaymentId: string): Promise<{ status: string; message: string }>;
}

class DeferredGatewayAdapter implements PaymentProviderAdapter {
  readonly name: PaymentProviderName = 'none';
  readonly isConfigured = false;

  async createPaymentIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentResult> {
    return {
      provider: 'none',
      providerPaymentId: `deferred_${input.orderNumber}`,
      status: 'NOT_INITIATED',
      clientPayload: {
        gatewayReady: true,
        active: false,
        idempotencyKey: input.idempotencyKey,
      },
      message:
        'Online payment gateway is not yet enabled. Your order has been recorded with payment status NOT_INITIATED.',
    };
  }

  async verifyPayment(): Promise<VerifyPaymentResult> {
    return {
      verified: false,
      status: 'PENDING',
      transactionReference: '',
      reason: 'No live payment gateway is configured. Manual owner verification is required.',
    };
  }

  async handleWebhook(): Promise<WebhookResult> {
    return {
      accepted: false,
      eventType: 'unconfigured',
      providerPaymentId: '',
      status: 'PENDING',
      idempotentReplay: false,
    };
  }

  async refundPayment(): Promise<RefundResult> {
    return {
      accepted: false,
      refundReference: '',
      status: 'FAILED',
      message: 'Online refunds require an active payment provider connection.',
    };
  }

  async getPaymentStatus(): Promise<{ status: string; message: string }> {
    return {
      status: 'NOT_INITIATED',
      message: 'Payment gateway integration is deferred to the final activation stage.',
    };
  }
}

export function getPaymentProvider(configuredProvider?: string): PaymentProviderAdapter {
  const envProvider = (configuredProvider || process.env['PAYMENT_PROVIDER'] || 'none').toLowerCase();
  // Live adapters (Razorpay / Cashfree / Stripe) can be registered here once merchant credentials are approved.
  if (envProvider === 'none' || !envProvider) {
    return new DeferredGatewayAdapter();
  }
  return new DeferredGatewayAdapter();
}

export function verifyWebhookHmac(rawBody: string, signature: string, secret: string): boolean {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}
