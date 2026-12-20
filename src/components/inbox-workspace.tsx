'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Sparkles,
  Send,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  MessageSquare,
  Phone,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  CHANNEL_LABELS,
  DEAL_STAGES,
  formatCurrency,
  formatRelativeMinutes,
  getMinutesSince,
} from '@/lib/utils';
import type {
  ChannelType,
  Conversation,
  CurrencyCode,
  Deal,
  Message,
} from '@/lib/types';
import { Badge, Button, Card, Textarea } from './ui';

export function InboxWorkspace({
  workspaceId,
  workspaceName,
  currency,
  initialConversations,
  initialMessages,
  initialDeals,
}: {
  workspaceId: string;
  workspaceName: string;
  currency: CurrencyCode;
  initialConversations: Conversation[];
  initialMessages: Message[];
  initialDeals: Deal[];
}) {
  const router = useRouter();
  const [conversations] = useState<Conversation[]>(initialConversations);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [channelFilter, setChannelFilter] = useState<ChannelType | 'all'>('all');
  const [selectedConvId, setSelectedConvId] = useState<string>(
    initialConversations[0]?.id || ''
  );

  const [draftText, setDraftText] = useState('');
  const [isAiDraft, setIsAiDraft] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmingDealId, setConfirmingDealId] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const filteredConversations = useMemo(() => {
    if (channelFilter === 'all') return conversations;
    return conversations.filter((c) => c.channel === channelFilter);
  }, [conversations, channelFilter]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === selectedConvId) ||
      filteredConversations[0] ||
      null,
    [conversations, filteredConversations, selectedConvId]
  );

  const activeMessages = useMemo(() => {
    if (!activeConversation) return [];
    return messages.filter((m) => m.conversation_id === activeConversation.id);
  }, [messages, activeConversation]);

  const contactDeals = useMemo(() => {
    if (!activeConversation?.contact_id) return [];
    return deals.filter((d) => d.contact_id === activeConversation.contact_id);
  }, [deals, activeConversation]);

  async function handleGenerateAiDraft() {
    if (!activeConversation) return;
    setGeneratingAi(true);
    setAiNotice(null);

    try {
      const res = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceName,
          currency,
          contactName: activeConversation.contact?.full_name || 'عميلنا العزيز',
          countryCode: activeConversation.contact?.country_code || '+20',
          isHighRisk: Boolean(activeConversation.contact?.is_high_risk),
          messages: activeMessages.map((m) => ({
            direction: m.direction,
            content: m.content,
          })),
          deals: contactDeals.map((d) => ({
            title: d.title,
            amount: d.amount,
            stage: d.stage,
            payment_method: d.payment_method,
          })),
        }),
      });

      const data = await res.json();
      if (data.draft) {
        setDraftText(data.draft);
        setIsAiDraft(true);
        if (data.source === 'fallback') {
          setAiNotice(
            'تمت الصياغة بالقالب المقتصد (أضف GEMINI_API_KEY في Vercel لتفعيل Gemini AI الكامل).'
          );
        } else {
          setAiNotice('تمت صياغة رد واحد مكتمل بواسطة Gemini AI — راجعه ثم اضغط إرسال.');
        }
      }
    } catch {
      setAiNotice('تعذر الاتصال بخدمة الصياغة الذكية حالياً.');
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConversation || !draftText.trim()) return;

    setSending(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: activeConversation.id,
        workspace_id: workspaceId,
        direction: 'outbound',
        content: draftText.trim(),
        is_ai_draft: isAiDraft,
      })
      .select('*')
      .single();

    if (!error && data) {
      setMessages((prev) => [...prev, data as Message]);
      setDraftText('');
      setIsAiDraft(false);
      setAiNotice(null);
      router.refresh();
    }
    setSending(false);
  }

  async function handleConfirmCodDeal(dealId: string) {
    setConfirmingDealId(dealId);
    const supabase = createClient();
    const { error } = await supabase
      .from('deals')
      .update({ stage: 'confirmed_for_shipping' })
      .eq('id', dealId);

    if (!error) {
      setDeals((prev) =>
        prev.map((d) =>
          d.id === dealId ? { ...d, stage: 'confirmed_for_shipping' } : d
        )
      );
      router.refresh();
    }
    setConfirmingDealId(null);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">صندوق الوارد الموحد</h1>
        <p className="text-sm text-slate-500 mt-1">
          إدارة محادثات واتساب وإنستجرام وماسنجر بجانب طلبات العميل مع مساعد الرد المقتصد
          (Human-in-the-Loop)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[70vh]">
        {/* Right Column: Conversations List */}
        <Card className="lg:col-span-3 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-100 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'whatsapp', 'instagram', 'messenger'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    channelFilter === ch
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {ch === 'all' ? 'الكل' : CHANNEL_LABELS[ch]}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                لا توجد محادثات في هذا الفلتر حالياً.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const mins = getMinutesSince(conv.last_customer_msg_at);
                const slaAlert = conv.status === 'open' && mins >= 15;
                const isSelected = activeConversation?.id === conv.id;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setAiNotice(null);
                    }}
                    className={`w-full text-right p-3.5 transition-colors space-y-1.5 ${
                      isSelected ? 'bg-emerald-50/70 border-r-4 border-emerald-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900 truncate">
                        {conv.contact?.full_name || 'عميل'}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {formatRelativeMinutes(conv.last_customer_msg_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">{CHANNEL_LABELS[conv.channel]}</Badge>
                      {slaAlert && (
                        <Badge variant="destructive">
                          <Clock className="h-3 w-3" />
                          تأخر &gt; 15 د
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Center Column: Chat Thread + Lean AI Draft */}
        <Card className="lg:col-span-6 flex flex-col overflow-hidden">
          {!activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400 space-y-2">
              <MessageSquare className="h-8 w-8" />
              <p className="text-sm">اختر محادثة من القائمة لبدء الرد</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
                <div>
                  <h2 className="font-bold text-slate-900">
                    {activeConversation.contact?.full_name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    قناة: {CHANNEL_LABELS[activeConversation.channel]}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleGenerateAiDraft}
                  disabled={generatingAi}
                  className="border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                >
                  {generatingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  صياغة رد ذكي مقتصد
                </Button>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/50 min-h-[300px] max-h-[460px]">
                {activeMessages.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-8">
                    لا توجد رسائل في هذه المحادثة بعد.
                  </p>
                ) : (
                  activeMessages.map((msg) => {
                    const isOutbound = msg.direction === 'outbound';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isOutbound ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                            isOutbound
                              ? 'bg-emerald-600 text-white rounded-tr-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          <div
                            className={`mt-1.5 flex items-center justify-between gap-3 text-[11px] ${
                              isOutbound ? 'text-emerald-100' : 'text-slate-400'
                            }`}
                          >
                            <span>{formatRelativeMinutes(msg.created_at)}</span>
                            {msg.is_ai_draft && (
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <Sparkles className="h-3 w-3" /> رد مقتصد بالذكاء الاصطناعي
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3.5 border-t border-slate-200 bg-white space-y-2"
              >
                {aiNotice && (
                  <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    {aiNotice}
                  </div>
                )}
                <Textarea
                  placeholder="اكتب ردك هنا أو اضغط «صياغة رد ذكي مقتصد» لتجميع الإجابة في رسالة واحدة..."
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={3}
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    رسالة واحدة مكتملة = توفير حتى 60% من رسوم WhatsApp API
                  </span>
                  <Button type="submit" disabled={sending || !draftText.trim()}>
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    إرسال الرد
                  </Button>
                </div>
              </form>
            </>
          )}
        </Card>

        {/* Left Column: Contact Profile & Orders */}
        <Card className="lg:col-span-3 p-4 space-y-4">
          {!activeConversation?.contact ? (
            <p className="text-xs text-slate-400 text-center py-6">
              بيانات العميل ستظهر هنا عند اختيار محادثة.
            </p>
          ) : (
            <>
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <h3 className="font-bold text-slate-900">ملف العميل</h3>
                <p className="font-extrabold text-base text-slate-900">
                  {activeConversation.contact.full_name}
                </p>
                <p className="text-xs text-slate-600 flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {activeConversation.contact.normalized_phone}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="success">
                    ناجح: {activeConversation.contact.successful_orders_count}
                  </Badge>
                  <Badge variant="destructive">
                    مرتجع: {activeConversation.contact.cod_return_count}
                  </Badge>
                </div>

                {(activeConversation.contact.is_high_risk ||
                  activeConversation.contact.cod_return_count > 0) && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      عميل عالي المخاطر: لديه مرتجعات سابقة. تأكد من العنوان أو اقترح دفعاً
                      مسبقاً.
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900">
                  طلبات العميل ({contactDeals.length})
                </h3>
                {contactDeals.length === 0 ? (
                  <p className="text-xs text-slate-400">لا توجد طلبات مسجلة لهذا العميل.</p>
                ) : (
                  contactDeals.map((deal) => {
                    const stageMeta = DEAL_STAGES.find((s) => s.key === deal.stage);
                    const needsCodConfirmation =
                      deal.stage === 'new_inquiry' ||
                      deal.stage === 'awaiting_cod_confirmation';

                    return (
                      <div
                        key={deal.id}
                        className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/50"
                      >
                        <p className="font-bold text-xs text-slate-900">{deal.title}</p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-slate-800">
                            {formatCurrency(deal.amount, currency)}
                          </span>
                          <Badge variant="secondary">
                            {stageMeta?.shortLabel || deal.stage}
                          </Badge>
                        </div>
                        {needsCodConfirmation && (
                          <Button
                            type="button"
                            size="sm"
                            className="w-full"
                            disabled={confirmingDealId === deal.id}
                            onClick={() => handleConfirmCodDeal(deal.id)}
                          >
                            {confirmingDealId === deal.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                            تأكيد طلب الـ COD للشحن
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
