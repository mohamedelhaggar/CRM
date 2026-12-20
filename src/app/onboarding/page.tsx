'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, Loader2, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { seedDemoDataForWorkspace } from '@/lib/seed-demo';
import type { CurrencyCode } from '@/lib/types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select } from '@/components/ui';

export default function OnboardingPage() {
  const router = useRouter();
  const [storeName, setStoreName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('EGP');
  const [loadDemo, setLoadDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!storeName.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const { data: workspace, error: wsError } = await supabase
        .from('workspaces')
        .insert({
          name: storeName.trim(),
          currency,
          plan: 'free',
          created_by: user.id,
        })
        .select('id')
        .single();

      if (wsError || !workspace) {
        setError(wsError?.message || 'تعذر إنشاء مساحة العمل.');
        setLoading(false);
        return;
      }

      if (loadDemo) {
        await seedDemoDataForWorkspace(supabase, workspace.id);
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('حدث خطأ غير متوقع أثناء إعداد المتجر.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">جهّز متجرك في خطوة واحدة</h1>
          <p className="text-sm text-slate-500">
            سننشئ لك مساحة عمل معزولة بالكامل بحماية RLS لعملائك وطلباتك
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>بيانات المتجر الأساسية</CardTitle>
            <CardDescription>يمكنك تعديل هذه الإعدادات لاحقاً في أي وقت</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">اسم المتجر أو الشركة</label>
                <Input
                  required
                  placeholder="مثال: متجر النخبة للأزياء"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">العملة الافتراضية</label>
                <Select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                >
                  <option value="EGP">جنيه مصري (EGP)</option>
                  <option value="SAR">ريال سعودي (SAR)</option>
                  <option value="AED">درهم إماراتي (AED)</option>
                </Select>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loadDemo}
                  onChange={(e) => setLoadDemo(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="text-sm">
                  <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    تعبئة المتجر ببيانات تجريبية عربية
                  </span>
                  <span className="text-xs text-emerald-800 block mt-0.5">
                    يضيف 5 عملاء و6 طلبات COD و3 محادثات لتجربة لوحة القيادة والـ Kanban فوراً
                  </span>
                </div>
              </label>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                إنشاء المتجر والدخول للوحة القيادة
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
