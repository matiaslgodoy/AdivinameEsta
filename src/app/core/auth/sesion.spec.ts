import { CLAVE_SESION } from '../supabase/supabase';
import { haySesionPendiente } from './sesion';

const almacen = (datos: Record<string, string>) => ({ getItem: (k: string) => datos[k] ?? null });

describe('haySesionPendiente', () => {
  it('no carga Supabase si nunca se ingresó', () => {
    expect(haySesionPendiente(almacen({}), 'http://localhost:4200/')).toBe(false);
  });

  it('lo carga si hay una sesión guardada', () => {
    expect(haySesionPendiente(almacen({ [CLAVE_SESION]: '{}' }), 'http://localhost:4200/')).toBe(
      true,
    );
  });

  it('lo carga al volver del link del mail', () => {
    expect(haySesionPendiente(almacen({}), 'http://localhost:4200/perfil?code=abc')).toBe(true);
  });

  it('usa la clave con la que supabase-js guarda la sesión', () => {
    expect(CLAVE_SESION).toBe('sb-kbpqsvtxdjucxieffkwy-auth-token');
  });
});
