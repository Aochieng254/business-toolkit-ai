DROP POLICY "Users can record their own sign-ins" ON public.login_audit_logs;
DROP POLICY "Admins can view sign-in history" ON public.login_audit_logs;

CREATE POLICY "Users can record their own sign-ins"
  ON public.login_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Admins can view sign-in history"
  ON public.login_audit_logs
  FOR SELECT
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));