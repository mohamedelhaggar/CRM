'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 6) {
      setError('يجب أن تكون كلمة المرور 6 أحرف على الأقل.');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message || 'تعذر إنشاء الحساب، تأكد من البريد الإلكتروني.');
        setLoading(false);
        return;
      }

      if (data.session) {
        router.push('/onboarding');
        router.refresh();
      } else {
        setNeedsConfirmation(true);
        setLoading(false);
      }
    } catch {
      setError('حدث خطأ أثناء الاتصال بالخادم.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900">إنشاء حساب جديد في وصلة</h1>
          <p className="text-sm text-slate-500">باقة البداية مجانية بدون بطاقة ائتمان</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>ابدأ متجرك الآن</CardTitle>
            <CardDescription>خطوة واحدة وتدخل مباشرةً إلى لوحة إدارة عملائك</CardDescription>
          </CardHeader>
          <CardContent>
            {needsConfirmation ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                <p className="font-bold text-emerald-900">تم إنشاء الحساب بنجاح!</p>
                <p className="text-sm text-emerald-800">
                  تم إرسال رابط تأكيد إلى بريدك الإلكتروني ({email}). افتح الرابط لتفعيل الحساب
                  ثم سجّل الدخول.
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  الانتقال لتسجيل الدخول
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSignup} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">البريد الإلكتروني</label>
                  <Input
                    type="email"
                    required
                    dir="ltr"
                    placeholder="owner@store.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">كلمة المرور</label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    dir="ltr"
                    placeholder="6 أحرف على الأقل"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  إنشاء الحساب
                </Button>

                <p className="text-center text-sm text-slate-600 pt-2">
                  لديك حساب بالفعل؟{' '}
                  <Link href="/login" className="font-bold text-emerald-600 hover:underline">
                    تسجيل الدخول
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
