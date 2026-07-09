import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export async function fetchOnlineLeaderboards() {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.from('leaderboards').select('*').order('reps', { ascending: false }).order('time', { ascending: true });
  if (error) {
    throw error;
  }

  return data || [];
}

export async function saveOnlineEntry(modeId, entry) {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.from('leaderboards').insert([
    {
      mode_id: modeId,
      name: entry.name,
      reps: entry.reps,
      time: entry.time,
      mode_title: entry.mode,
    },
  ]);

  if (error) {
    throw error;
  }

  return data;
}
