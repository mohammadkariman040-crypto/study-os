import { createClient } from 'npm:@supabase/supabase-js@2';

const appOrigin = 'https://mohammadkariman040-crypto.github.io'; // Exact production origin; no wildcard CORS.
const corsHeaders = {
  'Access-Control-Allow-Origin': appOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const origin = req.headers.get('origin');
  if (origin && origin !== appOrigin) return json({ error: 'Origin is not allowed' }, 403);

  const url = Deno.env.get('SUPABASE_URL');
  const publishableMap = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}');
  const secretMap = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  const anon = Deno.env.get('SUPABASE_ANON_KEY') || publishableMap.default || Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  // Use the legacy JWT service key first with supabase-js v2. Supabase keeps legacy keys valid through 2026;
  // a future migration to sb_secret should use @supabase/server or an apikey-only transport.
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || secretMap.default || Deno.env.get('SUPABASE_SECRET_KEY');
  if (!url || !anon || !service) return json({ error: 'Supabase server credentials are not configured' }, 503);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Authentication required' }, 401);
  const callerClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: authData, error: authError } = await callerClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: 'Invalid session' }, 401);
  const caller = authData.user;
  const admin = createClient(url, service, { auth: { persistSession: false } });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
  const action = String(body.action || '');
  const { data: callerProfile, error: callerProfileError } = await admin.from('study_os_user_profiles').select('*').eq('user_id', caller.id).maybeSingle();
  const isPrimaryAdmin = callerProfile?.role === 'admin' && callerProfile?.approved === true && callerProfile?.approval_status === 'approved' && callerProfile?.access_suspended !== true;
  if (callerProfileError) return json({ error: 'Account permissions could not be verified' }, 503);

  // Admin privilege is assigned only by trusted database migration/administration, never by browser input.
  const isApprovedManager = callerProfile?.role === 'manager' && callerProfile?.approved === true && callerProfile?.approval_status === 'approved' && callerProfile?.access_suspended !== true;
  if (callerProfile?.access_suspended === true && action !== 'account_status') return json({ error: 'This account access has been suspended by the primary administrator' }, 403);
  if (['list', 'approve_account', 'reject_account', 'set_user_role', 'suspend_account', 'restore_account', 'list_all_devices', 'revoke_any_device', 'restore_any_device'].includes(action) && !isPrimaryAdmin) return json({ error: 'Only an approved Study OS admin can manage account approvals and device access' }, 403);
  if (['list_shared', 'view_shared'].includes(action) && !isPrimaryAdmin && !isApprovedManager) return json({ error: 'An approved manager role is required' }, 403);

  try {
    if (action === 'account_status') {
      const { data: profile, error } = await admin.from('study_os_user_profiles')
        .select('user_id,email,role,approved,approval_status,access_suspended,suspended_at,created_at')
        .eq('user_id', caller.id).maybeSingle();
      if (error) throw error;
      if (!profile) return json({ error: 'Account profile has not been created yet' }, 404);
      return json({ profile, isPrimaryAdmin });
    }
    if (action === 'approve_account' || action === 'reject_account') {
      const userId = String(body.userId || '');
      if (!userId || userId === caller.id) return json({ error: 'A different account id is required' }, 400);
      const { data: existing, error: existingError } = await admin.from('study_os_user_profiles')
        .select('user_id,role,approved,approval_status,access_suspended')
        .eq('user_id', userId).maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return json({ error: 'Account not found' }, 404);
      if (existing.role === 'admin') return json({ error: 'The primary administrator cannot be changed from this panel' }, 403);
      if (existing.access_suspended === true) return json({ error: 'Use restore_account to restore this suspended account' }, 409);
      if (action === 'reject_account' && existing.approved === true && existing.approval_status === 'approved') return json({ error: 'Use suspend_account for an approved account; educational data will be preserved' }, 409);
      const approved = action === 'approve_account';
      const { data: target, error } = await admin.from('study_os_user_profiles')
        .update({
          approved,
          approval_status: approved ? 'approved' : 'rejected',
          reviewed_at: new Date().toISOString(),
          reviewed_by: caller.id,
          rejection_reason: approved ? null : String(body.reason || 'درخواست عضویت تأیید نشد').slice(0, 240),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId).select('user_id,email,role,approved,approval_status,reviewed_at').maybeSingle();
      if (error) throw error;
      if (!target) return json({ error: 'Account not found' }, 404);
      await audit(admin, caller.id, userId, userId, approved ? 'approve_account' : 'reject_account', {});
      return json({ ok: true, account: target });
    }
    if (action === 'suspend_account') {
      const userId = String(body.userId || '');
      if (!userId || userId === caller.id) return json({ error: 'A different account id is required' }, 400);
      const { data: existing, error: lookupError } = await admin.from('study_os_user_profiles')
        .select('user_id,role,approved,approval_status,access_suspended')
        .eq('user_id', userId).maybeSingle();
      if (lookupError) throw lookupError;
      if (!existing) return json({ error: 'Account not found' }, 404);
      if (existing.role === 'admin') return json({ error: 'The primary administrator cannot be suspended here' }, 403);
      if (existing.access_suspended === true) return json({ error: 'Account is already suspended' }, 409);
      if (existing.approved !== true || existing.approval_status !== 'approved') return json({ error: 'Only an approved account can be suspended' }, 409);

      const now = new Date().toISOString();
      const { error: banError } = await admin.auth.admin.updateUserById(userId, { ban_duration: '876000h' });
      if (banError) throw banError;

      const { data: target, error: updateError } = await admin.from('study_os_user_profiles')
        .update({ approved: false, access_suspended: true, suspended_at: now, suspended_by: caller.id, updated_at: now })
        .eq('user_id', userId).eq('approved', true)
        .select('user_id,email,role,approved,approval_status,access_suspended,suspended_at')
        .maybeSingle();
      if (updateError || !target) {
        await admin.auth.admin.updateUserById(userId, { ban_duration: 'none' });
        if (updateError) throw updateError;
        return json({ error: 'Account changed before suspension; refresh the list and try again' }, 409);
      }
      // Existing device records and educational cloud snapshots are intentionally retained.
      const { error: deviceError } = await admin.from('study_os_devices')
        .update({ online_until: now, updated_at: now }).eq('user_id', userId);
      if (deviceError) throw deviceError;
      await audit(admin, caller.id, userId, userId, 'suspend_account', { preservedEducationalData: true });
      return json({ ok: true, account: target, educationalDataPreserved: true });
    }
    if (action === 'restore_account') {
      const userId = String(body.userId || '');
      if (!userId || userId === caller.id) return json({ error: 'A different account id is required' }, 400);
      const { data: existing, error: lookupError } = await admin.from('study_os_user_profiles')
        .select('user_id,role,approved,approval_status,access_suspended')
        .eq('user_id', userId).maybeSingle();
      if (lookupError) throw lookupError;
      if (!existing) return json({ error: 'Account not found' }, 404);
      if (existing.role === 'admin') return json({ error: 'The primary administrator cannot be restored from this panel' }, 403);
      if (existing.access_suspended !== true) return json({ error: 'Account is not suspended' }, 409);

      const now = new Date().toISOString();
      const { data: target, error: updateError } = await admin.from('study_os_user_profiles')
        .update({ approved: true, approval_status: 'approved', access_suspended: false, suspended_at: null, suspended_by: null, rejection_reason: null, reviewed_at: now, reviewed_by: caller.id, updated_at: now })
        .eq('user_id', userId).eq('access_suspended', true)
        .select('user_id,email,role,approved,approval_status,access_suspended')
        .maybeSingle();
      if (updateError) throw updateError;
      if (!target) return json({ error: 'Account changed before restoration; refresh the list and try again' }, 409);
      const { error: unbanError } = await admin.auth.admin.updateUserById(userId, { ban_duration: 'none' });
      if (unbanError) {
        // Keep the profile closed if Auth could not lift the ban.
        await admin.from('study_os_user_profiles')
          .update({ approved: false, access_suspended: true, suspended_at: now, suspended_by: caller.id, updated_at: now })
          .eq('user_id', userId);
        throw unbanError;
      }
      await audit(admin, caller.id, userId, userId, 'restore_account', { preservedEducationalData: true });
      return json({ ok: true, account: target, educationalDataPreserved: true });
    }
    if (action === 'set_user_role') {
      const userId = String(body.userId || '');
      const requestedRole = String(body.role || '');
      if (!userId || userId === caller.id) return json({ error: 'A different account id is required' }, 400);
      if (!['user', 'manager'].includes(requestedRole)) return json({ error: 'Only user or manager roles are allowed' }, 400);
      const { data: existing, error: existingError } = await admin.from('study_os_user_profiles')
        .select('user_id,role,approved,approval_status')
        .eq('user_id', userId).maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return json({ error: 'Account not found' }, 404);
      if (existing.role === 'admin') return json({ error: 'Primary administrator roles cannot be changed here' }, 403);
      if (existing.approved !== true || existing.approval_status !== 'approved') return json({ error: 'Approve the account before changing its role' }, 409);
      const { data: target, error } = await admin.from('study_os_user_profiles')
        .update({ role: requestedRole, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .select('user_id,email,role,approved,approval_status')
        .single();
      if (error) throw error;
      await audit(admin, caller.id, userId, userId, 'set_user_role', { previousRole: existing.role, role: requestedRole });
      return json({ ok: true, account: target });
    }
    if (action === 'list_all_devices') {
      const { data, error } = await admin.from('study_os_devices')
        .select('id,user_id,device_label,device_type,status,current_section,activity_state,last_seen_at,online_until,created_at')
        .order('last_seen_at', { ascending: false }).limit(900);
      if (error) throw error;
      return json({ devices: (data || []).map((device: any) => ({
        ...device,
        online: device.status === 'active' && Date.parse(device.online_until || '') > Date.now(),
      })) });
    }
    if (action === 'revoke_any_device') {
      const deviceId = String(body.deviceId || '');
      if (!deviceId) return json({ error: 'Device id is required' }, 400);
      const { data, error } = await admin.from('study_os_devices')
        .update({ status: 'revoked', revoked_at: new Date().toISOString(), online_until: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', deviceId).eq('status', 'active').select('id,user_id').maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: 'Active device not found' }, 404);
      await audit(admin, caller.id, data.user_id, data.user_id, 'revoke_device', { deviceId: data.id });
      return json({ ok: true });
    }
    if (action === 'restore_any_device') {
      const deviceId = String(body.deviceId || '');
      if (!deviceId) return json({ error: 'Device id is required' }, 400);
      const { data, error } = await admin.rpc('study_os_admin_restore_device', { p_admin_user_id: caller.id, p_device_id: deviceId });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result || result.restored !== true) return json({ error: result?.error_code === 'device_limit' ? 'The account already has three active devices' : 'Revoked device could not be restored', code: result?.error_code || 'restore_failed' }, 409);
      await audit(admin, caller.id, result.owner_user_id, result.owner_user_id, 'restore_device', { deviceId });
      return json({ ok: true });
    }
    if (action === 'invite') {
      return json({ error: 'Direct invitations are disabled. Users must request an account and await primary-admin approval.' }, 410);
    }
    if (action === 'list') {
      const { data, error } = await admin.from('study_os_user_profiles').select('user_id,email,role,approved,approval_status,access_suspended,suspended_at,created_at,reviewed_at').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      const { data: devices, error: deviceError } = await admin.from('study_os_devices')
        .select('id,user_id,device_label,device_type,status,current_section,activity_state,last_seen_at,online_until')
        .order('last_seen_at', { ascending: false }).limit(900);
      if (deviceError) throw deviceError;
      return json({
        users: data || [],
        devices: (devices || []).map((device: any) => ({
          ...device,
          online: device.status === 'active' && Date.parse(device.online_until || '') > Date.now(),
        })),
      });
    }
    if (action === 'grant_access') {
      const email = String(body.managerEmail || '').trim().toLowerCase();
      const scope = body.scope === 'full' ? 'full' : 'summary';
      if (!email) return json({ error: 'Manager email is required' }, 400);
      const { data: manager, error } = await admin.from('study_os_user_profiles').select('user_id,email,role,approved,approval_status').ilike('email', email).maybeSingle();
      if (error) throw error;
      if (!manager || manager.role !== 'manager' || !manager.approved || manager.approval_status !== 'approved') return json({ error: 'This account is not an approved manager. Ask the primary admin to invite it as a manager first.' }, 404);
      const { data: grant, error: saveError } = await admin.from('study_os_access_grants').upsert({ owner_id: caller.id, manager_id: manager.user_id, scope, active: true, revoked_at: null }, { onConflict: 'owner_id,manager_id' }).select('*').single();
      if (saveError) throw saveError;
      await audit(admin, caller.id, caller.id, manager.user_id, 'grant_access', { scope, grantId: grant.id });
      return json({ ok: true, grant });
    }
    if (action === 'list_my_grants') {
      const { data, error } = await admin.from('study_os_access_grants').select('id,manager_id,scope,active,created_at').eq('owner_id', caller.id).order('created_at', { ascending: false });
      if (error) throw error;
      const ids = [...new Set((data || []).map((g: any) => g.manager_id))];
      const { data: profiles, error: profileError } = ids.length ? await admin.from('study_os_user_profiles').select('user_id,email').in('user_id', ids) : { data: [], error: null };
      if (profileError) throw profileError;
      const byId = new Map((profiles || []).map((p: any) => [p.user_id, p.email]));
      const grants = (data || []).map((g: any) => ({ ...g, managerEmail: byId.get(g.manager_id) || null }));
      return json({ grants });
    }
    if (action === 'revoke_access') {
      const grantId = String(body.grantId || '');
      const { data, error } = await admin.from('study_os_access_grants').update({ active: false, revoked_at: new Date().toISOString() }).eq('id', grantId).eq('owner_id', caller.id).select('*').maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: 'Grant not found or not owned by caller' }, 404);
      await audit(admin, caller.id, caller.id, data.manager_id, 'revoke_access', { grantId });
      return json({ ok: true });
    }
    if (action === 'list_shared') {
      const { data, error } = await admin.from('study_os_access_grants').select('id,owner_id,scope,created_at').eq('manager_id', caller.id).eq('active', true);
      if (error) throw error;
      const ids = [...new Set((data || []).map((g: any) => g.owner_id))];
      const { data: profiles, error: profileError } = ids.length ? await admin.from('study_os_user_profiles').select('user_id,email').in('user_id', ids) : { data: [], error: null };
      if (profileError) throw profileError;
      const byId = new Map((profiles || []).map((p: any) => [p.user_id, p.email]));
      return json({ shared: (data || []).map((g: any) => ({ ...g, ownerEmail: byId.get(g.owner_id) || null })) });
    }
    if (action === 'view_shared') {
      const ownerId = String(body.ownerId || '');
      const { data: grant, error: grantError } = await admin.from('study_os_access_grants').select('id,scope').eq('owner_id', ownerId).eq('manager_id', caller.id).eq('active', true).maybeSingle();
      if (grantError) throw grantError;
      if (!grant) return json({ error: 'No active owner consent exists for this data' }, 403);
      const { data: sync, error: syncError } = await admin.from('study_os_sync').select('payload,updated_at').eq('user_id', ownerId).maybeSingle();
      if (syncError) throw syncError;
      if (!sync) return json({ error: 'Owner has no cloud data yet' }, 404);
      await audit(admin, caller.id, ownerId, caller.id, 'view_shared', { scope: grant.scope, grantId: grant.id });
      if (grant.scope === 'summary') return json({ summary: summarizePayload(sync.payload), updatedAt: sync.updated_at });
      return json({ payload: sync.payload, updatedAt: sync.updated_at, scope: 'full' });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (_error) {
    return json({ error: 'The requested account operation could not be completed' }, 500);
  }
});

async function audit(client: any, actorId: string, ownerId: string, managerId: string, action: string, details: Record<string, unknown>) {
  const { error } = await client.from('study_os_access_audit').insert({ actor_id: actorId, owner_id: ownerId, manager_id: managerId, action, details });
  if (error) throw new Error('Audit log could not be written');
}
function parseSnapshotSection(value: unknown): Record<string, any> {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return {}; }
  }
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};
}
function countBuckets(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (!value || typeof value !== 'object') return 0;
  return Object.values(value as Record<string, unknown>).reduce<number>((sum, item) => sum + (Array.isArray(item) ? item.length : 0), 0);
}
function summarizePayload(payload: any) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { dataAvailable: false };
  const exam = parseSnapshotSection(payload.pasokhBargDigitalV2);
  const study = parseSnapshotSection(payload.pasokhBargStudyOS_v2);
  const books = Array.isArray(exam.books) ? exam.books : [];
  const chapters = books.flatMap((book: any) => Array.isArray(book?.chapters) ? book.chapters : []);
  const exams = chapters.flatMap((chapter: any) => Array.isArray(chapter?.exams) ? chapter.exams : []);
  const questionCount = exams.reduce((sum: number, entry: any) => sum + (Array.isArray(entry?.questions) ? entry.questions.length : 0), 0);
  const sessions = Array.isArray(study.sessions) ? study.sessions : [];
  const externalTests = Array.isArray(study.externalTests) ? study.externalTests : [];
  const calendarEvents = Array.isArray(study.calendarEvents) ? study.calendarEvents : [];
  const recurringClasses = Array.isArray(study.recurringClasses) ? study.recurringClasses : [];
  const dailyRows = Array.isArray(exam.dailyTestLog) ? exam.dailyTestLog : [];
  // Return counts only for a summary grant: no names, dates, email addresses, notes or answer content.
  return {
    dataAvailable: Object.keys(exam).length > 0 || Object.keys(study).length > 0,
    summaryOnly: true,
    answerSheet: {
      bookCount: books.length,
      chapterCount: chapters.length,
      examCount: exams.length,
      questionCount,
      dailyTestDayCount: dailyRows.length,
      recordedDailyQuestionCount: dailyRows.reduce((sum: number, row: any) => sum + (Array.isArray(row?.keys) ? row.keys.length : 0), 0),
    },
    study: {
      sessionCount: sessions.length,
      studySeconds: sessions.reduce((sum: number, session: any) => sum + Math.max(0, Number(session?.duration) || 0), 0),
      taskCount: countBuckets(study.tasks),
      planCount: countBuckets(study.plans),
      reviewScheduleCount: study.reviewSchedule && typeof study.reviewSchedule === 'object' ? Object.keys(study.reviewSchedule).length : 0,
      externalTestCount: externalTests.length,
      calendarEventCount: calendarEvents.length,
      recurringClassCount: recurringClasses.length,
    },
    note: 'Only anonymous record counts and total study time are included. Names, dates, notes, answer content and uploaded documents are not shared in summary mode.',
  };
}
