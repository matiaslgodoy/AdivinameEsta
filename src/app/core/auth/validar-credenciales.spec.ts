import { errorDeContrasena, errorDeMail } from './validar-credenciales';

describe('errorDeMail', () => {
  it.each(['vos@ejemplo.com', 'a.b+c@sub.dominio.com.ar', '  vos@ejemplo.com  '])(
    'acepta %s',
    (mail) => expect(errorDeMail(mail)).toBeNull(),
  );

  it.each([
    'vos',
    'vos@',
    '@ejemplo.com',
    'vos@ejemplo',
    'vos@ejemplo.c',
    'v os@ejemplo.com',
    'vos@@ejemplo.com',
    'vos@ejemplo..com',
  ])('rechaza %s', (mail) => expect(errorDeMail(mail)).toMatch(/formato válido/));

  it('pide el mail si está vacío', () => {
    expect(errorDeMail('   ')).toBe('Escribí tu mail.');
  });
});

describe('errorDeContrasena', () => {
  it('solo pide que no esté vacía', () => {
    expect(errorDeContrasena('')).toBe('Escribí tu contraseña.');
    expect(errorDeContrasena('corta')).toBeNull();
  });
});
