import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { urlOnRequestHost } from '@/lib/tenant';

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  await supabase.auth.signOut({ scope: 'local' });

  return NextResponse.redirect(urlOnRequestHost(request, '/login'));
}
