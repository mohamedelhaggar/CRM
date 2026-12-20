'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check, Webhook, Save, Loader2, Shield } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { CurrencyCode, Workspace } from '@/lib/types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from './ui';

export function SettingsPanel({ workspace }: { workspace: Workspace }) {
  const router = useRouter();
  const [name, setName] = useState(workspace.name);
  const [currency, setCurrency] = useState<CurrencyCode>(workspace.currency);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [origin, setOrigin] = useState('https://your-app.vercel.app');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const webhookUrl = `${origin}/api/webhooks/leads`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const supabase = createClient();

    const { error } = await supabase
      .from('workspaces')
      .update({ name: name.trim(), currency })
      .eq('id', workspace.id);

    if (!error) {
      setSavedMsg('تم حفظ إعدادات المتجر بنجاح.');
      router.refresh();
    } else {
      setSavedMsg(`تعذر الحفظ: ${error.message}`);
    }
    setSaving(false);
  }

  function copyValue(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  }

  const samplePayload = JSON.stringify(
    {
      full_name: 'أحمد علي',
      phone: '01098765432',
      country_code: '+20',
      source: 'whatsapp',
      channel: 'whatsapp',
      message: 'السلام عليكم، عايز أطلب المنتج والدفع عند الاستلام',
      deal_title: 'طلب جديد من Make.com',
      amount: 1200,
      payment_method: 'cod',
    },
    null,
    2
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">الإعدادات والربط</h1>
        <p className="text-sm text-slate-500 mt-1">
          تحكّم في بيانات مساحة العمل والعملة، واربط متجرك أو Make.com عبر الـ Webhook
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات المتجر (Workspace)</CardTitle>
          <CardDescription>تعديل اسم المتجر والعملة الافتراضية المعروضة في التقارير</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">اسم المتجر</label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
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

            <div className="md:col-span-2 flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-emerald-700">
                {savedMsg || ''}
              </span>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ التغييرات
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Webhook className="h-5 w-5 text-emerald-600" />
            الربط الآلي عبر Webhook (Make.com / WhatsApp / المتاجر)
          </CardTitle>
          <CardDescription>
            استخدم هذا الرابط والمفتاح السري لإرسال أي عميل أو طلب جديد تلقائياً إلى وصلة CRM
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Webhook URL (POST)</label>
            <div className="flex gap-2">
              <Input readOnly dir="ltr" value={webhookUrl} className="bg-slate-50 font-mono text-xs" />
              <Button
                type="button"
                variant="outline"
                onClick={() => copyValue('url', webhookUrl)}
              >
                {copiedField === 'url' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                نسخ
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Header السري (<code className="font-mono">x-webhook-secret</code>)
            </label>
            <div className="flex gap-2">
              <Input
                readOnly
                dir="ltr"
                value={workspace.webhook_secret}
                className="bg-slate-50 font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => copyValue('secret', workspace.webhook_secret)}
              >
                {copiedField === 'secret' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                نسخ
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                مثال جسم الطلب (JSON Body لـ Make.com)
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => copyValue('json', samplePayload)}
              >
                {copiedField === 'json' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                نسخ JSON
              </Button>
            </div>
            <pre
              dir="ltr"
              className="rounded-lg bg-slate-900 text-emerald-300 p-4 text-xs overflow-x-auto font-mono"
            >
              {samplePayload}
            </pre>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600" />
            الباقة والأمان
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">
              الباقة الحالية:{' '}
              <Badge variant="success">
                {workspace.plan === 'free'
                  ? 'البداية (Starter Free)'
                  : workspace.plan === 'growth'
                  ? 'النمو (Growth - $29/شهر)'
                  : 'الاحتراف (Pro AI - $69/شهر)'}
              </Badge>
            </p>
            <p className="text-xs text-slate-500">
              بيانات متجرك محمية بعزل كامل على مستوى الصفوف (Supabase Row Level Security).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
