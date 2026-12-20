import type { SupabaseClient } from '@supabase/supabase-js';

export async function seedDemoDataForWorkspace(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<{ error?: string }> {
  const demoContacts = [
    {
      workspace_id: workspaceId,
      full_name: 'أحمد محمود عبد الرحمن',
      normalized_phone: '+201012345678',
      country_code: '+20',
      source: 'whatsapp',
      successful_orders_count: 3,
      cod_return_count: 0,
      is_high_risk: false,
    },
    {
      workspace_id: workspaceId,
      full_name: 'سارة خالد العتيبي',
      normalized_phone: '+966501234567',
      country_code: '+966',
      source: 'instagram',
      successful_orders_count: 1,
      cod_return_count: 2,
      is_high_risk: true,
    },
    {
      workspace_id: workspaceId,
      full_name: 'كريم طارق الشريف',
      normalized_phone: '+201123456789',
      country_code: '+20',
      source: 'store',
      successful_orders_count: 5,
      cod_return_count: 0,
      is_high_risk: false,
    },
    {
      workspace_id: workspaceId,
      full_name: 'منى حسن الدوسري',
      normalized_phone: '+966559876543',
      country_code: '+966',
      source: 'whatsapp',
      successful_orders_count: 0,
      cod_return_count: 3,
      is_high_risk: true,
    },
    {
      workspace_id: workspaceId,
      full_name: 'يوسف عادل نصار',
      normalized_phone: '+201234567890',
      country_code: '+20',
      source: 'messenger',
      successful_orders_count: 2,
      cod_return_count: 0,
      is_high_risk: false,
    },
  ];

  const { data: contacts, error: contactError } = await supabase
    .from('contacts')
    .upsert(demoContacts, { onConflict: 'workspace_id,normalized_phone' })
    .select('id, normalized_phone');

  if (contactError || !contacts) {
    return { error: contactError?.message || 'تعذر إدخال العملاء التجريبيين' };
  }

  const byPhone = new Map(contacts.map((c) => [c.normalized_phone, c.id]));
  const c1 = byPhone.get('+201012345678');
  const c2 = byPhone.get('+966501234567');
  const c3 = byPhone.get('+201123456789');
  const c4 = byPhone.get('+966559876543');
  const c5 = byPhone.get('+201234567890');

  if (!c1 || !c2 || !c3 || !c4 || !c5) {
    return { error: 'تعذر ربط معرفات العملاء التجريبيين' };
  }

  const { error: dealsError } = await supabase.from('deals').insert([
    {
      workspace_id: workspaceId,
      contact_id: c1,
      title: 'طلب #1041 - طقم كاجوال صيفي',
      amount: 1450,
      payment_method: 'cod',
      stage: 'new_inquiry',
      external_order_id: 'ORD-1041',
    },
    {
      workspace_id: workspaceId,
      contact_id: c2,
      title: 'طلب #1042 - حقيبة جلد طبيعي',
      amount: 2200,
      payment_method: 'cod',
      stage: 'awaiting_cod_confirmation',
      external_order_id: 'ORD-1042',
    },
    {
      workspace_id: workspaceId,
      contact_id: c3,
      title: 'طلب #1043 - حذاء رياضي أبيض',
      amount: 1850,
      payment_method: 'prepaid',
      stage: 'confirmed_for_shipping',
      external_order_id: 'ORD-1043',
    },
    {
      workspace_id: workspaceId,
      contact_id: c5,
      title: 'طلب #1044 - ساعة كلاسيك',
      amount: 3100,
      payment_method: 'cod',
      stage: 'in_transit',
      external_order_id: 'ORD-1044',
    },
    {
      workspace_id: workspaceId,
      contact_id: c1,
      title: 'طلب #1038 - قميص كتان بيج',
      amount: 980,
      payment_method: 'prepaid',
      stage: 'delivered',
      external_order_id: 'ORD-1038',
    },
    {
      workspace_id: workspaceId,
      contact_id: c4,
      title: 'طلب #1035 - عطر شرقي فاخر',
      amount: 1750,
      payment_method: 'cod',
      stage: 'rto_returned',
      external_order_id: 'ORD-1035',
    },
  ]);

  if (dealsError) {
    return { error: dealsError.message };
  }

  const now = Date.now();
  const { data: conversations, error: convError } = await supabase
    .from('conversations')
    .insert([
      {
        workspace_id: workspaceId,
        contact_id: c1,
        channel: 'whatsapp',
        status: 'open',
        last_customer_msg_at: new Date(now - 25 * 60000).toISOString(),
      },
      {
        workspace_id: workspaceId,
        contact_id: c2,
        channel: 'instagram',
        status: 'open',
        last_customer_msg_at: new Date(now - 6 * 60000).toISOString(),
      },
      {
        workspace_id: workspaceId,
        contact_id: c5,
        channel: 'messenger',
        status: 'open',
        last_customer_msg_at: new Date(now - 40 * 60000).toISOString(),
      },
    ])
    .select('id, contact_id');

  if (convError || !conversations) {
    return { error: convError?.message || 'تعذر إنشاء المحادثات التجريبية' };
  }

  const convByContact = new Map(conversations.map((c) => [c.contact_id, c.id]));
  const conv1 = convByContact.get(c1);
  const conv2 = convByContact.get(c2);
  const conv3 = convByContact.get(c5);

  if (conv1 && conv2 && conv3) {
    await supabase.from('messages').insert([
      {
        conversation_id: conv1,
        workspace_id: workspaceId,
        direction: 'inbound',
        content: 'السلام عليكم، لو سمحت الطقم الكاجوال متاح مقاس L والشحن للقاهرة بكام؟',
        is_ai_draft: false,
        created_at: new Date(now - 25 * 60000).toISOString(),
      },
      {
        conversation_id: conv1,
        workspace_id: workspaceId,
        direction: 'outbound',
        content:
          'وعليكم السلام يا أستاذ أحمد! أيوه مقاس L متاح حالياً، السعر 1,450 ج.م والشحن للقاهرة 70 ج.م (بيوصل خلال 48 ساعة والدفع عند الاستلام). تحب نأكد الطلب على نفس عنوانك السابق؟',
        is_ai_draft: true,
        created_at: new Date(now - 24 * 60000).toISOString(),
      },
      {
        conversation_id: conv2,
        workspace_id: workspaceId,
        direction: 'inbound',
        content: 'مساء الخير، طلبت الحقيبة الجلد وحابة أتأكد متى التوصيل للرياض؟',
        is_ai_draft: false,
        created_at: new Date(now - 6 * 60000).toISOString(),
      },
      {
        conversation_id: conv3,
        workspace_id: workspaceId,
        direction: 'inbound',
        content: 'هل في ضمان على الساعة الكلاسيك؟',
        is_ai_draft: false,
        created_at: new Date(now - 40 * 60000).toISOString(),
      },
    ]);
  }

  return {};
}
