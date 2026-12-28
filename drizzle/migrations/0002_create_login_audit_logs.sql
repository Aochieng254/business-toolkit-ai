CREATE TABLE public.login_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  signed_in_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX login_audit_logs_signed_in_at_idx
  ON public.login_audit_logs (signed_in_at DESC, id DESC);

CREATE INDEX login_audit_logs_user_id_idx
  ON public.login_audit_logs (user_id);

ALTER TABLE public.login_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.login_audit_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.login_audit_logs TO authenticated;
GRANT ALL ON TABLE public.login_audit_logs TO service_role;

CREATE POLICY "Users can record their own sign-ins"
  ON public.login_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view sign-in history"
  ON public.login_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));