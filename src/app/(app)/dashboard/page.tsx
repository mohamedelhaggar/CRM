import Link from 'next/link';
import {
  ShoppingBag,
  ShieldCheck,
  AlertTriangle,
  Clock,
  TrendingUp,
  ArrowLeft,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getActiveWorkspace } from '@/lib/workspace';
import { DEAL_STAGES, formatCurrency, getMinutesSince } from '@/lib/utils';
import type { Contact, Conversation, Deal } from '@/lib/types';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { SeedDemoButton } from '@/components/seed-demo-button';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const { workspace } = await getActiveWorkspace();
  const supabase = createClient();

  const [dealsRes, contactsRes, conversationsRes] = await Promise.all([
    supabase
      .from('deals')
      .select('*, contact:contacts(*)')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('cod_return_count', { ascending: false }),
    supabase
      .from('conversations')
      .select('*')
      .eq('workspace_id', workspace.id)
      .eq('status', 'open'),
  ]);

  const deals = (dealsRes.data || []) as Deal[];
  const contacts = (contactsRes.data || []) as Contact[];
  const openConversations = (conversationsRes.data || []) as Conversation[];

  const totalDeals = deals.length;
  const codDeals = deals.filter((d) => d.payment_method === 'cod');
  const confirmedCodDeals = codDeals.filter((d) =>
    ['confirmed_for_shipping', 'in_transit', 'delivered'].includes(d.stage)
  );
  const codConfirmationRate =
    codDeals.length > 0
      ? Math.round((confirmedCodDeals.length / codDeals.length) * 100)
      : 0;

  const returnedDeals = deals.filter((d) => d.stage === 'rto_returned');
  const rtoRate =
    totalDeals > 0 ? Math.round((returnedDeals.length / totalDeals) * 100) : 0;

  const slaBreachedCount = openConversations.filter(
    (c) => getMinutesSince(c.last_customer_msg_at) >= 15
  ).length;

  const confirmedSalesAmount = deals
    .filter((d) =>
      ['confirmed_for_shipping', 'in_transit', 'delivered'].includes(d.stage)
    )
    .reduce((acc, d) => acc + Number(d.amount || 0), 0);

  const highRiskContacts = contacts.filter(
    (c) => c.is_high_risk || c.cod_return_count > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">لوحة القيادة الرئيسية</h1>
          <p className="text-sm text-slate-500 mt-1">
            ملخص الأداء الفوري للطلبات وتأكيد الدفع عند الاستلام ومؤشر الاستجابة (SLA)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {totalDeals === 0 && <SeedDemoButton workspaceId={workspace.id} />}
          <Link
            href="/pipeline"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
          >
            فتح لوحة Kanban
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">إجمالي الطلبات</span>
              <div className="h-9 w-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                <ShoppingBag className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-slate-900">{totalDeals}</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                مؤكد: {formatCurrency(confirmedSalesAmount, workspace.currency)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">نسبة تأكيد الـ COD</span>
              <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-emerald-700">
                {codConfirmationRate}%
              </span>
              <span className="text-xs text-slate-500">
                {confirmedCodDeals.length} من {codDeals.length} طلب COD
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">نسبة المرتجعات (RTO)</span>
              <div className="h-9 w-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-red-600">{rtoRate}%</span>
              <span className="text-xs text-slate-500">
                {returnedDeals.length} طلبات مرتجعة
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">
                تنبيهات SLA (&gt; 15 د)
              </span>
              <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-amber-600">
                {slaBreachedCount}
              </span>
              <Link href="/inbox" className="text-xs font-bold text-emerald-600 hover:underline">
                الرد الآن ←
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stage Breakdown & High-Risk COD Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              توزيع الطلبات عبر مراحل درع الـ COD
            </CardTitle>
            <CardDescription>
              متابعة فورية لعدد الطلبات وقيمتها في كل مرحلة من مراحل البيع والشحن
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {DEAL_STAGES.map((stage) => {
              const stageDeals = deals.filter((d) => d.stage === stage.key);
              const stageSum = stageDeals.reduce(
                (acc, d) => acc + Number(d.amount || 0),
                0
              );
              const pct =
                totalDeals > 0
                  ? Math.round((stageDeals.length / totalDeals) * 100)
                  : 0;

              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${stage.dotClass}`} />
                      <span className="font-semibold text-slate-800">{stage.label}</span>
                      <Badge variant="secondary">{stageDeals.length}</Badge>
                    </div>
                    <span className="text-xs font-bold text-slate-600">
                      {formatCurrency(stageSum, workspace.currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${stage.dotClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-4 w-4" />
              عملاء عالي المخاطر (High-Risk COD)
            </CardTitle>
            <CardDescription>
              عملاء لديهم سوابق مرتجعات — يُنصح بطلب تأكيد أو دفع مسبق قبل الشحن
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {highRiskContacts.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                لا يوجد عملاء مرتفعو المخاطر حالياً.
              </p>
            ) : (
              highRiskContacts.slice(0, 5).map((contact) => (
                <div
                  key={contact.id}
                  className="rounded-lg border border-red-100 bg-red-50/40 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">
                      {contact.full_name}
                    </p>
                    <p className="text-xs text-slate-500" dir="ltr">
                      {contact.normalized_phone}
                    </p>
                  </div>
                  <Badge variant="destructive">
                    {contact.cod_return_count} مرتجع
                  </Badge>
                </div>
              ))
            )}
            <Link
              href="/contacts"
              className="block text-center text-xs font-bold text-emerald-600 hover:underline pt-2"
            >
              عرض جميع العملاء في الدليل ←
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
