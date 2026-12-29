CREATE TABLE IF NOT EXISTS public._import_sql_staging (
  id integer PRIMARY KEY,
  body text NOT NULL
);
ALTER TABLE public._import_sql_staging ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public._import_sql_staging FROM anon, authenticated;
GRANT ALL ON public._import_sql_staging TO service_role;