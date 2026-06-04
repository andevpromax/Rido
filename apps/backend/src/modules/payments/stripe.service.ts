import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private stripe: InstanceType<typeof Stripe>;
  private readonly logger = new Logger(StripeService.name);

  constructor(private configService: ConfigService) {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    
    if (!stripeSecretKey || stripeSecretKey === 'sk_test_mock_key_for_development') {
      this.logger.warn('STRIPE_SECRET_KEY not configured, using test mode');
      // Use a test key for development (will use latest API version)
      this.stripe = new Stripe('sk_test_51MockKeyForDevelopmentOnly');
    } else {
      this.stripe = new Stripe(stripeSecretKey);
    }
  }

  /**
   * Create or get Stripe customer for user
   */
  async getOrCreateCustomer(userId: string, email?: string, name?: string): Promise<string> {
    try {
      // Search for existing customer by metadata
      const existingCustomers = await this.stripe.customers.list({
        limit: 1,
        email: email,
      });

      if (existingCustomers.data.length > 0) {
        return existingCustomers.data[0].id;
      }

      // Create new customer
      const customer = await this.stripe.customers.create({
        email,
        name,
        metadata: {
          userId,
        },
      });

      return customer.id;
    } catch (error) {
      this.logger.error('Error creating Stripe customer:', error);
      throw error;
    }
  }

  /**
   * Create a SetupIntent for adding payment method
   */
  async createSetupIntent(customerId: string) {
    try {
      return await this.stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ['card'],
      });
    } catch (error) {
      this.logger.error('Error creating setup intent:', error);
      throw error;
    }
  }

  /**
   * Attach payment method to customer
   */
  async attachPaymentMethod(paymentMethodId: string, customerId: string) {
    try {
      return await this.stripe.paymentMethods.attach(paymentMethodId, {
        customer: customerId,
      });
    } catch (error) {
      this.logger.error('Error attaching payment method:', error);
      throw error;
    }
  }

  /**
   * Detach payment method from customer
   */
  async detachPaymentMethod(paymentMethodId: string) {
    try {
      return await this.stripe.paymentMethods.detach(paymentMethodId);
    } catch (error) {
      this.logger.error('Error detaching payment method:', error);
      throw error;
    }
  }

  /**
   * Get payment method details
   */
  async getPaymentMethod(paymentMethodId: string) {
    try {
      return await this.stripe.paymentMethods.retrieve(paymentMethodId);
    } catch (error) {
      this.logger.error('Error retrieving payment method:', error);
      throw error;
    }
  }

  /**
   * Create a payment intent for charging
   */
  async createPaymentIntent(
    amount: number,
    currency: string,
    customerId: string,
    paymentMethodId?: string,
    metadata?: Record<string, string>,
  ) {
    try {
      const params: any = {
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        customer: customerId,
        metadata,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
      };

      if (paymentMethodId) {
        params.payment_method = paymentMethodId;
        params.confirm = true;
      }

      return await this.stripe.paymentIntents.create(params);
    } catch (error) {
      this.logger.error('Error creating payment intent:', error);
      throw error;
    }
  }

  /**
   * Confirm a payment intent
   */
  async confirmPaymentIntent(paymentIntentId: string, paymentMethodId: string) {
    try {
      return await this.stripe.paymentIntents.confirm(paymentIntentId, {
        payment_method: paymentMethodId,
      });
    } catch (error) {
      this.logger.error('Error confirming payment intent:', error);
      throw error;
    }
  }

  /**
   * Create a refund
   */
  async createRefund(paymentIntentId: string, amount?: number, reason?: string) {
    try {
      const params: any = {
        payment_intent: paymentIntentId,
      };

      if (amount) {
        params.amount = Math.round(amount * 100); // Convert to cents
      }

      if (reason) {
        params.metadata = { reason };
      }

      return await this.stripe.refunds.create(params);
    } catch (error) {
      this.logger.error('Error creating refund:', error);
      throw error;
    }
  }

  /**
   * Get customer's default payment method
   */
  async getCustomerDefaultPaymentMethod(customerId: string): Promise<string | null> {
    try {
      const customer = await this.stripe.customers.retrieve(customerId);
      if ('deleted' in customer && customer.deleted) {
        return null;
      }
      return (customer as any).invoice_settings?.default_payment_method as string || null;
    } catch (error) {
      this.logger.error('Error getting default payment method:', error);
      return null;
    }
  }

  /**
   * Set customer's default payment method
   */
  async setCustomerDefaultPaymentMethod(customerId: string, paymentMethodId: string): Promise<void> {
    try {
      await this.stripe.customers.update(customerId, {
        invoice_settings: {
          default_payment_method: paymentMethodId,
        },
      });
    } catch (error) {
      this.logger.error('Error setting default payment method:', error);
      throw error;
    }
  }
}
