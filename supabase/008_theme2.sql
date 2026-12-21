-- Tema propio para el 2º juego del día (juegos propios en slot 2: arbol, dosis...)
-- y admin_save_day acepta theme2 y trivia.
alter table days add column if not exists theme2 jsonb;

do $$
declare def text;
begin
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('''theme2''' in def) = 0 then
    def := replace(def, '''theme'', d.theme,', '''theme'', d.theme, ''theme2'', d.theme2,');
    if position('''theme2''' in def) = 0 then raise exception 'get_today'; end if;
    execute def;
  end if;
  def := pg_get_functiondef('public.get_board(int, text)'::regprocedure);
  if position('rd.theme2' in def) = 0 then
    def := replace(def, 'rd.game2_key, rd.theme,', 'rd.game2_key, rd.theme, rd.theme2,');
    if position('rd.theme2' in def) = 0 then raise exception 'get_board'; end if;
    execute def;
  end if;
  def := pg_get_functiondef('public.admin_save_day(int, text, jsonb)'::regprocedure);
  if position('theme2' in def) = 0 then
    def := replace(def, '    theme = coalesce(p_day->''theme'', theme),',
      '    theme = coalesce(p_day->''theme'', theme),
    theme2 = case when p_day ? ''theme2'' then p_day->''theme2'' else theme2 end,
    trivia = case when p_day ? ''trivia'' then p_day->''trivia'' else trivia end,');
    if position('theme2' in def) = 0 then raise exception 'admin_save_day'; end if;
    execute def;
  end if;
end $$;
