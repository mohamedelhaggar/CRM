'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  AlertTriangle,
  Banknote,
  CreditCard,
  Loader2,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { DEAL_STAGES, formatCurrency } from '@/lib/utils';
import type { Contact, CurrencyCode, Deal, DealStage, PaymentMethod } from '@/lib/types';
import { Badge, Button, Card, Input, Select } from './ui';

export function PipelineBoard({
  workspaceId,
  currency,
  initialDeals,
  contacts,
}: {
  workspaceId: string;
  currency: CurrencyCode;
  initialDeals: Deal[];
  contacts: Contact[];
}) {
  const router = useRouter();
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add deal form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [contactId, setContactId] = useState(contacts[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [stage, setStage] = useState<DealStage>('new_inquiry');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function moveDeal(dealId: string, targetStage: DealStage) {
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === targetStage) return;

    const previousDeals = deals;
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage: targetStage } : d))
    );

    const supabase = createClient();
    const { error: updateErr } = await supabase
      .from('deals')
      .update({ stage: targetStage })
      .eq('id', dealId);

    if (updateErr) {
      setDeals(previousDeals);
      return;
    }

    // Automatically update contact COD return / success stats
    if (deal.contact) {
      if (targetStage === 'rto_returned' && deal.stage !== 'rto_returned') {
        const nextReturns = (deal.contact.cod_return_count || 0) + 1;
        await supabase
          .from('contacts')
          .update({ cod_return_count: nextReturns, is_high_risk: true })
          .eq('id', deal.contact.id);
      } else if (targetStage === 'delivered' && deal.stage !== 'delivered') {
        const nextSuccess = (deal.contact.successful_orders_count || 0) + 1;
        await supabase
          .from('contacts')
          .update({ successful_orders_count: nextSuccess })
          .eq('id', deal.contact.id);
      }
    }

    router.refresh();
  }

  async function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !contactId) {
      setError('يرجى إدخال عنوان الطلب واختيار العميل أولاً.');
      return;
    }

    setSaving(true);
    setError(null);
    const supabase = createClient();

    const { data, error: insertErr } = await supabase
      .from('deals')
      .insert({
        workspace_id: workspaceId,
        contact_id: contactId,
        title: title.trim(),
        amount: Number(amount) || 0,
        payment_method: paymentMethod,
        stage,
      })
      .select('*, contact:contacts(*)')
      .single();

    if (insertErr || !data) {
      setError(insertErr?.message || 'تعذر إضافة الطلب.');
      setSaving(false);
      return;
    }

    setDeals((prev) => [data as Deal, ...prev]);
    setTitle('');
    setAmount('');
    setShowAddForm(false);
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            لوحة المبيعات ودرع الـ COD
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            اسحب الكارت بين الأعمدة أو غيّر المرحلة مباشرة لتحديث حالة الطلب وسجل مرتجعات العميل
          </p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddForm ? 'إغلاق النموذج' : 'إضافة طلب جديد'}
        </Button>
      </div>

      {showAddForm && (
        <Card className="p-5 border-emerald-200 bg-emerald-50/30">
          <form onSubmit={handleCreateDeal} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-bold text-slate-700">عنوان الطلب / المنتج</label>
              <Input
                required
                placeholder="مثال: طلب #1050 - جاكيت شتوي"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">العميل</label>
              <Select value={contactId} onChange={(e) => setContactId(e.target.value)} required>
                {contacts.length === 0 ? (
                  <option value="">أضف عميلاً من دليل العملاء أولاً</option>
                ) : (
                  contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.normalized_phone})
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">المبلغ ({currency})</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">طريقة الدفع</label>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                <option value="cod">دفع عند الاستلام (COD)</option>
                <option value="prepaid">مدفوع مسبقاً</option>
              </Select>
            </div>

            <div className="md:col-span-3 space-y-1">
              <label className="text-xs font-bold text-slate-700">المرحلة الابتدائية</label>
              <Select
                value={stage}
                onChange={(e) => setStage(e.target.value as DealStage)}
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              {error && <span className="text-xs text-red-600">{error}</span>}
              <Button type="submit" disabled={saving || contacts.length === 0}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                حفظ الطلب
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Kanban Columns */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {DEAL_STAGES.map((col) => {
          const colDeals = deals.filter((d) => d.stage === col.key);
          const colTotal = colDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);

          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggingId) {
                  moveDeal(draggingId, col.key);
                  setDraggingId(null);
                }
              }}
              className="w-72 shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 flex flex-col max-h-[75vh]"
            >
              <div className="p-3.5 border-b border-slate-200/80 bg-white rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dotClass}`} />
                    <h2 className="font-bold text-sm text-slate-900">{col.label}</h2>
                  </div>
                  <Badge variant="secondary">{colDeals.length}</Badge>
                </div>
                <p className="text-xs font-semibold text-slate-500 mt-1">
                  {formatCurrency(colTotal, currency)}
                </p>
              </div>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {colDeals.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
                    اسحب أي طلب هنا
                  </div>
                ) : (
                  colDeals.map((deal) => {
                    const isHighRisk =
                      deal.contact?.is_high_risk ||
                      (deal.contact?.cod_return_count || 0) > 0;

                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={() => setDraggingId(deal.id)}
                        onDragEnd={() => setDraggingId(null)}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm hover:border-emerald-300 cursor-grab active:cursor-grabbing space-y-2.5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-slate-900 leading-snug">
                            {deal.title}
                          </h3>
                        </div>

                        <div className="text-xs text-slate-600 flex items-center justify-between">
                          <span className="font-semibold truncate">
                            {deal.contact?.full_name || 'عميل غير محدد'}
                          </span>
                          <span className="font-extrabold text-slate-900 shrink-0">
                            {formatCurrency(deal.amount, currency)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {deal.payment_method === 'cod' ? (
                            <Badge variant="warning">
                              <Banknote className="h-3 w-3" />
                              COD
                            </Badge>
                          ) : (
                            <Badge variant="success">
                              <CreditCard className="h-3 w-3" />
                              مدفوع
                            </Badge>
                          )}

                          {isHighRisk && (
                            <Badge variant="destructive">
                              <AlertTriangle className="h-3 w-3" />
                              مخاطر مرتجع ({deal.contact?.cod_return_count || 1})
                            </Badge>
                          )}
                        </div>

                        <div className="pt-1 border-t border-slate-100">
                          <Select
                            value={deal.stage}
                            onChange={(e) =>
                              moveDeal(deal.id, e.target.value as DealStage)
                            }
                            className="h-8 text-xs bg-slate-50"
                          >
                            {DEAL_STAGES.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                نقل إلى: {opt.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
