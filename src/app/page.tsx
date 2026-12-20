import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ShieldCheck,
  MessageSquare,
  Kanban,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect('/dashboard');
    }
  } catch {
    // Allow landing page to render if env vars are not configured yet
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50/30 to-slate-50">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-slate-900 block leading-none">
              وصلة CRM
            </span>
            <span className="text-xs text-slate-500">Wasla Conversational CRM</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-semibold text-slate-700 hover:text-slate-950 px-3 py-2"
          >
            تسجيل الدخول
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm transition-colors"
          >
            ابدأ مجاناً
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-20">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            مصمم خصيصاً لتجار الأونلاين في مصر والسعودية والخليج
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
            اجمع محادثاتك، واحمِ متجرك من مرتجعات{' '}
            <span className="text-emerald-600">الدفع عند الاستلام</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            أول نظام CRM عربي أصيل (RTL) يجمع رسائل واتساب وإنستجرام، ويؤكد طلبات الـ COD عبر
            لوحة Kanban ذكية، ويقترح ردود ذكاء اصطناعي «مقتصدة» لتوفير فاتورة ميتا — بسعر ثابت
            لفريقك كله وعمولة 0%.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-bold text-white hover:bg-emerald-700 shadow-md transition-colors"
            >
              أنشئ متجرك في أقل من دقيقة
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-bold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              لدي حساب بالفعل
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-16">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Kanban className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-lg text-slate-900">درع الـ COD والمرتجعات</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              تتبع كل طلب من الاستفسار حتى التسليم مع تنبيه فوري باللون الأحمر للعملاء ذوي
              سوابق المرتجعات (High-Risk COD).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-lg text-slate-900">صندوق وارد ومؤشر SLA</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              شاشة واحدة للمحادثات بجانب ملف العميل وطلباته، مع تنبيه تلقائي لأي عميل ينتظر
              الرد أكثر من 15 دقيقة.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-lg text-slate-900">ذكاء اصطناعي مقتصد باللهجات</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              يصيغ رداً واحداً مكتملاً باللهجة المصرية أو الخليجية بدلاً من 4 رسائل متقطعة
              لتقليص فاتورة WhatsApp API بموافقة الموظف.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-700">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> عزل بيانات كامل (RLS)
          </span>
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> توحيد تلقائي لأرقام (+20 / +966 / +971)
          </span>
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Webhook جاهز للربط مع Make.com
          </span>
        </div>
      </main>
    </div>
  );
}
