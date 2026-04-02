import { NextRequest, NextResponse } from 'next/server';

const DODO_TEST_API = 'https://test.dodopayments.com';
const DODO_LIVE_API = 'https://live.dodopayments.com';

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.DODO_PAYMENT_API_KEY;
    const productId = process.env.DODO_PAYMENT_PRODUCT_ID;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Payment is not configured. Set DODO_PAYMENT_API_KEY in .env.local.' },
        { status: 503 }
      );
    }

    if (!productId) {
      return NextResponse.json(
        {
          error:
            'No product configured. Create a product in Dodo Payments Dashboard and set DODO_PAYMENT_PRODUCT_ID in .env.local.',
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email : 'customer@crowdwise.app';
    const name = typeof body.name === 'string' ? body.name : 'Customer';
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    const baseUrl =
      origin ||
      (host ? `http://${host}` : '') ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
      'http://localhost:3000';
    const returnUrl = `${baseUrl.replace(/\/$/, '')}/payment?success=1`;

    const useLive = process.env.DODO_PAYMENT_LIVE === 'true';
    const base = useLive ? DODO_LIVE_API : DODO_TEST_API;

    const res = await fetch(`${base}/checkouts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        product_cart: [{ product_id: productId, quantity: 1 }],
        customer: { email, name },
        return_url: returnUrl,
      }),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const rawMessage =
        typeof err?.message === 'string'
          ? err.message
          : typeof err?.error === 'string'
            ? err.error
            : err && typeof err === 'object'
              ? JSON.stringify(err)
              : 'Checkout session failed';
      const isLiveNotEnabled =
        String(rawMessage).toLowerCase().includes('live payments not enabled');
      const details = isLiveNotEnabled
        ? 'Complete Account Verification in Dodo: 1) Go to https://app.dodopayments.com 2) Open the Verification section in the dashboard 3) Submit Product Information Form 4) Complete Identity (KYC) 5) Complete Payout Details (bank form). For registered businesses also complete Business (KYB). Approval usually takes 1–3 business days. See https://docs.dodopayments.com/guides/business-verification'
        : rawMessage;
      return NextResponse.json(
        { error: 'Checkout session failed', details },
        { status: res.status }
      );
    }

    const data = (await res.json()) as { checkout_url?: string };
    if (!data.checkout_url) {
      return NextResponse.json(
        { error: 'No checkout URL in response' },
        { status: 502 }
      );
    }

    return NextResponse.json({ checkout_url: data.checkout_url });
  } catch (e) {
    console.error('Payment checkout error:', e);
    return NextResponse.json(
      { error: 'Payment service error. Please try again.' },
      { status: 500 }
    );
  }
}
