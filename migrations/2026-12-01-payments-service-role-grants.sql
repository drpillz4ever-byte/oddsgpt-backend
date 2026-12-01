-- Restore server-side access to the payments table for the backend service role.
-- Required by payment initialization/verification and the protected admin dashboard.
-- This does not grant access to anon/authenticated users and does not disable RLS.
grant select, insert, update on table public.payments to service_role;
