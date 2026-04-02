'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, CreditCard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

export default function PaymentPage() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const handlePay = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/payment/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email || undefined,
          name: name || undefined,
        }),
      });
      const data = (await res.json()) as { checkout_url?: string; error?: string; details?: unknown };

      if (!res.ok) {
        const detailsStr =
          typeof data.details === 'string'
            ? data.details
            : data.details != null && typeof data.details === 'object'
              ? JSON.stringify(data.details)
              : undefined;
        toast({
          title: data.error || 'Payment error',
          description: detailsStr || undefined,
          variant: 'destructive',
        });
        return;
      }

      if (data.checkout_url) {
        window.location.href = data.checkout_url;
        return;
      }

      toast({ title: 'No checkout URL received', variant: 'destructive' });
    } catch {
      toast({ title: 'Network error. Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const success = searchParams.get('success') === '1';

  if (success) {
    return (
      <main className="min-h-screen bg-background">
        <header className="border-b border-white/10 bg-background/60 backdrop-blur-md sticky top-0 z-40">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
          </div>
        </header>
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <Card>
            <CardHeader>
              <CardTitle className="text-accent">Payment complete</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-white/70 mb-4">
                Thank you. Your payment was successful.
              </p>
              <Button asChild>
                <Link href="/">Back to CrowdWise</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-white/10 bg-background/60 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </header>
      <div className="mx-auto max-w-md px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-accent" />
              Payment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-white/70">
              Pay securely with Dodo Payments. Optional: enter your details below to pre-fill checkout.
            </p>
            <p className="text-xs text-white/50">
              Using live mode. If you see &quot;Live payments not enabled&quot;, complete{' '}
              <a
                href="https://docs.dodopayments.com/guides/business-verification"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline hover:no-underline"
              >
                Account Verification
              </a>
              : in{' '}
              <a
                href="https://app.dodopayments.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline hover:no-underline"
              >
                app.dodopayments.com
              </a>
              , open <strong>Verification</strong> → submit <strong>Product Information Form</strong>, <strong>KYC</strong>, and <strong>Payout Details</strong> (plus <strong>KYB</strong> if you’re a registered business). Approval typically takes 1–3 business days.
            </p>
            <div className="space-y-2">
              <Label htmlFor="payment-name">Name</Label>
              <Input
                id="payment-name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-white/5 border-white/15"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-email">Email</Label>
              <Input
                id="payment-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/5 border-white/15"
              />
            </div>
            <Button
              className="w-full"
              onClick={handlePay}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Redirecting to checkout…
                </>
              ) : (
                'Pay with Dodo'
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
