export type CurrencyCode = 'EGP' | 'SAR' | 'AED';
export type PlanType = 'free' | 'growth' | 'pro';
export type MemberRole = 'owner' | 'admin' | 'agent';
export type ContactSource = 'whatsapp' | 'instagram' | 'messenger' | 'store' | 'manual';
export type PaymentMethod = 'cod' | 'prepaid';
export type ChannelType = 'whatsapp' | 'instagram' | 'messenger';

export type DealStage =
  | 'new_inquiry'
  | 'awaiting_cod_confirmation'
  | 'confirmed_for_shipping'
  | 'in_transit'
  | 'delivered'
  | 'rto_returned';

export interface Workspace {
  id: string;
  name: string;
  currency: CurrencyCode;
  plan: PlanType;
  webhook_secret: string;
  created_by: string | null;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
}

export interface Contact {
  id: string;
  workspace_id: string;
  full_name: string;
  normalized_phone: string;
  country_code: string;
  source: ContactSource;
  successful_orders_count: number;
  cod_return_count: number;
  is_high_risk: boolean;
  created_at: string;
}

export interface Deal {
  id: string;
  workspace_id: string;
  contact_id: string;
  title: string;
  amount: number;
  payment_method: PaymentMethod;
  stage: DealStage;
  assigned_to: string | null;
  external_order_id: string | null;
  created_at: string;
  updated_at: string;
  contact?: Contact | null;
}

export interface Conversation {
  id: string;
  workspace_id: string;
  contact_id: string;
  channel: ChannelType;
  status: 'open' | 'closed';
  last_customer_msg_at: string;
  assigned_to: string | null;
  created_at: string;
  contact?: Contact | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  workspace_id: string;
  direction: 'inbound' | 'outbound';
  content: string;
  is_ai_draft: boolean;
  created_at: string;
}
