import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { normalizePhone } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const secret = request.headers.get('x-webhook-secret');
    if (!secret) {
      return NextResponse.json(
        { error: 'Missing x-webhook-secret header' },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            'Webhook ingestion requires SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables.',
        },
        { status: 503 }
      );
    }

    const supabaseAdmin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: workspace, error: wsErr } = await supabaseAdmin
      .from('workspaces')
      .select('id')
      .eq('webhook_secret', secret)
      .single();

    if (wsErr || !workspace) {
      return NextResponse.json(
        { error: 'Invalid webhook secret' },
        { status: 403 }
      );
    }

    const payload = await request.json();
    const fullName = String(payload.full_name || 'عميل جديد').trim();
    const rawPhone = String(payload.phone || '').trim();

    if (!rawPhone) {
      return NextResponse.json(
        { error: 'Field "phone" is required' },
        { status: 400 }
      );
    }

    const defaultCode = String(payload.country_code || '+20');
    const { normalized, countryCode } = normalizePhone(rawPhone, defaultCode);
    const validSources = ['whatsapp', 'instagram', 'messenger', 'store', 'manual'];
    const source = validSources.includes(payload.source) ? payload.source : 'whatsapp';

    const { data: contact, error: contactErr } = await supabaseAdmin
      .from('contacts')
      .upsert(
        {
          workspace_id: workspace.id,
          full_name: fullName,
          normalized_phone: normalized,
          country_code: countryCode,
          source,
        },
        { onConflict: 'workspace_id,normalized_phone' }
      )
      .select('id')
      .single();

    if (contactErr || !contact) {
      return NextResponse.json(
        { error: contactErr?.message || 'Failed to upsert contact' },
        { status: 500 }
      );
    }

    let dealId: string | null = null;
    if (payload.deal_title) {
      const paymentMethod =
        payload.payment_method === 'prepaid' ? 'prepaid' : 'cod';
      const { data: deal } = await supabaseAdmin
        .from('deals')
        .insert({
          workspace_id: workspace.id,
          contact_id: contact.id,
          title: String(payload.deal_title),
          amount: Number(payload.amount) || 0,
          payment_method: paymentMethod,
          stage:
            paymentMethod === 'cod'
              ? 'awaiting_cod_confirmation'
              : 'confirmed_for_shipping',
          external_order_id: payload.external_order_id
            ? String(payload.external_order_id)
            : null,
        })
        .select('id')
        .single();
      dealId = deal?.id || null;
    }

    let conversationId: string | null = null;
    if (payload.message) {
      const validChannels = ['whatsapp', 'instagram', 'messenger'];
      const channel = validChannels.includes(payload.channel)
        ? payload.channel
        : 'whatsapp';

      const { data: existingConv } = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('workspace_id', workspace.id)
        .eq('contact_id', contact.id)
        .eq('channel', channel)
        .eq('status', 'open')
        .limit(1)
        .maybeSingle();

      if (existingConv) {
        conversationId = existingConv.id;
        await supabaseAdmin
          .from('conversations')
          .update({ last_customer_msg_at: new Date().toISOString() })
          .eq('id', existingConv.id);
      } else {
        const { data: newConv } = await supabaseAdmin
          .from('conversations')
          .insert({
            workspace_id: workspace.id,
            contact_id: contact.id,
            channel,
            status: 'open',
            last_customer_msg_at: new Date().toISOString(),
          })
          .select('id')
          .single();
        conversationId = newConv?.id || null;
      }

      if (conversationId) {
        await supabaseAdmin.from('messages').insert({
          conversation_id: conversationId,
          workspace_id: workspace.id,
          direction: 'inbound',
          content: String(payload.message),
          is_ai_draft: false,
        });
      }
    }

    return NextResponse.json({
      success: true,
      workspace_id: workspace.id,
      contact_id: contact.id,
      deal_id: dealId,
      conversation_id: conversationId,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload' },
      { status: 400 }
    );
  }
}
