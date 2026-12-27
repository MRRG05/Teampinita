-- El saldo de cada persona se calcula sumando todos sus movimientos del casino, dos veces por persona y cada vez que alguien lo abre.
-- Con este índice la suma sale del propio índice, sin ir a la tabla: hoy ahorra algo y, sobre todo, tarda la mitad cuando haya muchos más movimientos.
-- No cambia ningún dato ni ninguna cuenta.
set local lock_timeout = '3s';
create index if not exists casino_mov_suma on casino_mov(player_id, what) include (amount);
