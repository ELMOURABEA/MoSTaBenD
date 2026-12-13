export type ChannelType =
  | 'whatsapp'
  | 'web'
  | 'messenger'
  | 'instagram'
  | 'telegram'
  | 'voice_live'
  | 'qr_counter'
  | 'sms'
  | 'mobile_app'
  | 'rx_ocr'
  | 'insurance'
  | 'email';

export type MessageType = 'text' | 'voice' | 'prescription' | 'order_quote' | 'ai_disclaimer' | 'system';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  direction: 'inbound' | 'outbound' | 'system';
  text: string;
  sender: string;
  at: string;
  type?: MessageType;
  audioDurationSeconds?: number;
  prescriptionUrl?: string;
  orderQuote?: {
    orderId: string;
    itemsSummary: string;
    totalEgp: number;
    patientName: string;
  };
  suggestedByAi?: boolean;
  sources?: GroundingSource[];
  mapPlaces?: GroundingSource[];
}

export interface Conversation {
  id: string;
  customer: string;
  customerPhone?: string;
  channel: ChannelType;
  status: 'unassigned' | 'active' | 'resolved';
  assignee: string | null;
  lockedBy: string | null;
  unreadCount?: number;
  lastMessageSnippet?: string;
  prescriptionAttached?: boolean;
  priority?: 'normal' | 'urgent';
  messages: ChatMessage[];
}

export interface ChatChannel {
  id: string;
  channelNumber?: number;
  type: ChannelType;
  name: string;
  nameEn?: string;
  descriptionAr?: string;
  enabled: boolean;
  status: 'live' | 'demo' | 'connected';
  accountHandle?: string;
  edgeFunction?: string;
}

export interface PaymentRecord {
  id: string;
  company: string;
  plan: string;
  method: 'QR' | 'Stripe' | 'PayPal' | 'InstaPay' | 'VodafoneCash';
  reference: string;
  amount?: number;
  currency?: string;
  status: 'pending_verification' | 'approved' | 'rejected';
  receiptUrl?: string;
  date?: string;
}

export interface BenDaState {
  channels: ChatChannel[];
  conversations: Conversation[];
  payments: PaymentRecord[];
  audit: {
    id: string;
    action: string;
    user: string;
    timestamp: string;
  }[];
}

export type MoSTaaState = BenDaState;
