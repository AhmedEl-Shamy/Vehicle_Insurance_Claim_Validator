import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bsvpcxgjrlclrsuytjpv.supabase.co';
const supabaseAnonKey = 'sb_publishable_x-WbYw5zal92TGO5qJMu6A_z2rgLWmM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);