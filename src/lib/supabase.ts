import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/config';

const supabaseUrl = SUPABASE_URL;
const supabaseAnonKey = SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      // Supabase Realtime sends RLS-filtered events; the customer's device id
      // rides along so the "device_reads_own_requests" policy can match rows.
      websocketHeaders: () => ({ 'x-device-id': getDeviceId() }),
    },
  },
});

const DEVICE_KEY = 'mida_device_id';

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export type RequestStatus = 'pending' | 'ready';

export interface DeviceRequest {
  id: string;
  customer_name: string;
  book_name: string;
  status: RequestStatus;
  pdf_name: string | null;
  created_at: string;
}

export interface AdminRequest {
  id: string;
  device_id: string;
  customer_name: string;
  book_name: string;
  summary_details: string;
  image_data: string;
  notes: string | null;
  status: RequestStatus;
  pdf_path: string | null;
  pdf_name: string | null;
  created_at: string;
}
