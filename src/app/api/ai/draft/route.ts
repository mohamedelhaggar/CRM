import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface DraftRequestBody {
  workspaceName?: string;
  currency?: string;
  contactName?: string;
  countryCode?: string;
  isHighRisk?: boolean;
  messages?: { direction: string; content: string }[];
  deals?: { title: string; amount: number; stage: string; payment_method: string }[];
}

function buildFallbackDraft(body: DraftRequestBody): string {
  const isGulf = body.countryCode === '+966' || body.countryCode === '+971';
  const name = body.contactName || 'عميلنا العزيز';
  const firstDeal = body.deals?.[0];

  if (isGulf) {
    const dealText = firstDeal
      ? ` بخصوص طلبك (${firstDeal.title}) بقيمة ${firstDeal.amount} ${body.currency || 'SAR'}`
      : '';
    const riskNote = body.isHighRisk
      ? ' ونظراً لضغط التوصيل، نؤكد لك شحناً فورياً عند الدفع المسبق أو تأكيد عنوان الاستلام الآن.'
      : ' يسعدنا تأكيد العنوان ورقم التواصل لتجهيز الشحن فوراً خلال 24-48 ساعة.';
    return `أهلاً بك يا ${name} في ${body.workspaceName || 'متجرنا'}!${dealText}.${riskNote} هل يناسبك نؤكد الطلب الآن؟`;
  }

  const dealText = firstDeal
    ? ` بخصوص طلبك (${firstDeal.title}) بسعر ${firstDeal.amount} ${body.currency || 'EGP'}`
    : '';
  const riskNote = body.isHighRisk
    ? ' ولضمان سرعة التوصيل بدون تأخير، ممكن نأكد العنوان بالتفصيل دلوقتي أو نحول لدفع إلكتروني.'
    : ' الشحن متاح وبيوصل خلال 48 ساعة، تحب نأكد الطلب والعنوان دلوقتي عشان نجهزه للشحن فوراً؟';
  return `أهلاً بحضرتك يا ${name} في ${body.workspaceName || 'متجرنا'}!${dealText}.${riskNote}`;
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const body = (await request.json()) as DraftRequestBody;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        draft: buildFallbackDraft(body),
        source: 'fallback',
      });
    }

    const isGulf = body.countryCode === '+966' || body.countryCode === '+971';
    const dialect = isGulf ? 'الخليجية السعودية المهذبة' : 'المصرية الودودة والمهنية';
    const historyText = (body.messages || [])
      .slice(-6)
      .map((m) => `${m.direction === 'inbound' ? 'العميل' : 'الموظف'}: ${m.content}`)
      .join('\n');
    const dealsText = (body.deals || [])
      .map(
        (d) =>
          `- ${d.title} | المبلغ: ${d.amount} ${body.currency || 'EGP'} | الدفع: ${d.payment_method} | المرحلة: ${d.stage}`
      )
      .join('\n');

    const prompt = `أنت مساعد خدمة عملاء ومبيعات لمتجر "${body.workspaceName || 'وصلة'}".
اكتب رداً واحداً فقط (رسالة واحدة مركزة ومكتملة لتوفير تكلفة رسائل WhatsApp API الجديدة) باللهجة ${dialect}.
القواعد الصارمة:
1. أجب على كل أسئلة العميل في رسالة واحدة قصيرة وواضحة (حد أقصى 3-4 جمل).
2. لا تخترع أسعاراً غير مذكورة في البيانات.
3. اختم بسؤال واضح لتأكيد طلب الدفع عند الاستلام (COD) والعنوان.${
      body.isHighRisk
        ? '\n4. تنبيه: العميل لديه مرتجعات سابقة، فاقترح بلطف تأكيد العنوان بدقة أو خيار الدفع المسبق.'
        : ''
    }

اسم العميل: ${body.contactName || 'العميل'}
طلبات العميل الحالية:
${dealsText || 'لا توجد طلبات مسجلة'}

آخر المحادثة:
${historyText || 'استفسار عام'}

اكتب نص الرد فقط بدون مقدمات أو علامات تنصيص:`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 250 },
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json({
        draft: buildFallbackDraft(body),
        source: 'fallback',
      });
    }

    const geminiData = await geminiRes.json();
    const generatedText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    return NextResponse.json({
      draft: generatedText || buildFallbackDraft(body),
      source: generatedText ? 'gemini' : 'fallback',
    });
  } catch {
    return NextResponse.json(
      { error: 'تعذر توليد مسودة الرد الذكي' },
      { status: 500 }
    );
  }
}
