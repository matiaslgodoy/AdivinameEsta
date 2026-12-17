import { CLAVE_SESION } from '../supabase/supabase';
import { errorAlVolver, haySesionPendiente } from './sesion';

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

  it('lo carga al volver de Google', () => {
    expect(haySesionPendiente(almacen({}), 'http://localhost:4200/?code=abc')).toBe(true);
  });

  it('usa la clave con la que supabase-js guarda la sesión', () => {
    // sb-<ref del proyecto>-auth-token (el ref sale de la URL, que está en .env)
    expect(CLAVE_SESION).toMatch(/^sb-[a-z0-9-]+-auth-token$/);
  });
});

describe('errorAlVolver', () => {
  it('no hay error en una vuelta normal', () => {
    expect(errorAlVolver('http://localhost:4200/?code=abc')).toBeNull();
  });

  it('avisa si se canceló en Google', () => {
    expect(errorAlVolver('http://localhost:4200/?error=access_denied')).toBe(
      'Cancelaste el ingreso con Google.',
    );
  });

  it('avisa de cualquier otro error', () => {
    expect(errorAlVolver('http://localhost:4200/?error=server_error&error_description=x')).toMatch(
      /No pudimos ingresarte/,
    );
  });
});
