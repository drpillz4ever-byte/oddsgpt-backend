-- Restore backend service-role access to the shared FREE-slip table.
-- Safe/additive: does not modify or delete any daily slip records.
GRANT SELECT, INSERT, UPDATE ON TABLE public.daily_slips TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.daily_slips_id_seq TO service_role;
