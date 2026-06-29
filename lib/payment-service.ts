export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  error?: string;
}

/**
 * Payment Service Abstraction Layer
 * 
 * Future Implementation:
 * Replace this simulatePayment call with the actual Razorpay JS SDK logic.
 * The Checkout UI is decoupled from this file and will not need to change.
 */
export const paymentService = {
  processPayment: async (amount: number): Promise<PaymentResponse> => {
    // Simulate network delay to make the UX feel real
    await new Promise(resolve => setTimeout(resolve, 1500));

    // TODO: Replace this with actual Razorpay SDK integration for production.
    // For development, always succeed to avoid confusing random failures.
    const txId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    return { success: true, transactionId: txId };
  }
};
