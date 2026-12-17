# AdivinameEsta 🎸

[![CI](https://github.com/matiaslgodoy/AdivinameEsta/actions/workflows/ci.yml/badge.svg)](https://github.com/matiaslgodoy/AdivinameEsta/actions/workflows/ci.yml)

**¿Cuánto sabés de rock nacional?** Escuchás un fragmento de un tema de rock nacional argentino
y tenés que adivinar cuál es. Si no la sacás, el fragmento se alarga: 1, 2, 3, 5, 10 y 20 segundos.
Cuanto antes aciertes, más puntos.

> **Proyecto personal.** AdivinameEsta es una idea mía y la desarrollo por mi cuenta, para
> aprender y ganar experiencia con Angular, Supabase y buenas prácticas de arquitectura.
> **No tiene fines de lucro**: no hay publicidad, pagos ni monetización de ningún tipo.

## Cómo se juega

- Cada partida tiene **5 temas**.
- Cada tema arranca con un fragmento de **1 s**. Si saltás o le errás, el fragmento sube a
  2 · 3 · 5 · 10 · 20 s (si estaba sonando, sigue sonando hasta el nuevo límite).
- Puntos según el intento en que aciertes: **100 · 80 · 60 · 40 · 20 · 10**.
- 🟨 = acertaste la banda pero no el tema.
- Antes de escuchar ves una **ficha** del tema: año, fans de la banda en Deezer, vistas en YouTube y dificultad
  estimada (según qué tan conocida es la banda comparada con el resto de la lista).
- Al final podés copiar tu resultado con cuadritos 🟩⬛⬜🟥 para compartirlo.

## Estado del proyecto

🚧 **Prototipo en desarrollo.** El juego funciona en local con temas al azar de 30 bandas.

### Hoja de ruta

1. Refactor a una arquitectura SOLID con rutas lazy (sin funcionalidades nuevas).
2. Base de datos y login opcional con Supabase (se va a poder seguir jugando sin cuenta).
3. Backoffice (`/admin`) para elegir los temas de cada día.
4. **Modo diario**: los mismos 5 temas para todos, con rachas.
5. Proxy de Deezer y deploy gratuito.

Un objetivo del proyecto es que la infraestructura cueste **$0** (todo en planes gratuitos).

## Stack

- [Angular](https://angular.dev) 21 — componentes standalone, signals, control flow y zoneless
- TypeScript 5.9 · Tailwind CSS v4 (sin preflight) + CSS propio
- [Vitest](https://vitest.dev) para los tests
- [API pública de Deezer](https://developers.deezer.com/api) para los metadatos y los previews de audio
- A futuro: [Supabase](https://supabase.com) (Postgres, Auth, RLS, Edge Functions)

## Correrlo en local

Requisitos: Node.js 24 (ver `.nvmrc`) y npm 11.

```bash
npm install
cp .env.example .env   # y completá SUPABASE_URL y SUPABASE_CLAVE_PUBLICA
npm start
```

Abrí http://localhost:4200.

> La conexión a Supabase no está en el código: `npm start`, `npm test` y `npm run build`
> arman `src/app/core/config/config-local.ts` desde `.env` (`scripts/generar-config.mjs`).
> Ninguno de los dos se sube al repo.

> **Importante:** usá `npm start` (`ng serve`). La API de Deezer no acepta llamadas directas
> desde el navegador (CORS), así que en desarrollo pasan por el proxy de `proxy.conf.mjs`
> (`/deezer` → `https://api.deezer.com`). En producción va a hacer falta un proxy propio.

**Vistas en YouTube (opcional):** copiá `.env.example` como `.env` y poné una clave de la
[YouTube Data API v3](https://console.cloud.google.com/apis/credentials). El proxy
(`/youtube` → `googleapis.com/youtube/v3`) le agrega la clave, así no queda en el código del
navegador. Sin clave el juego anda igual: la ficha muestra "—" y el botón de YouTube lleva a
la búsqueda del tema.

### Otros comandos

```bash
npm test        # tests con Vitest
npm run build   # build de producción en dist/
```

## Estructura

```
src/app/
  app.routes.ts            # "/" juego · "/admin" diferido y protegido
  core/
    catalogo/              # contrato CatalogoMusical (la fuente de música es intercambiable)
    deezer/                # implementación con Deezer: cuota, reintentos y caché
    youtube/               # video del tema en YouTube (vistas + link), con caché de 7 días
    audio/                 # reproducción de fragmentos
    auth/                  # guard de administrador
    util/                  # normalización de títulos, caché local
  juego/
    reglas.ts              # PASOS, PUNTOS, RONDAS y lógica pura de la partida
    partida.store.ts       # estado de la partida con signals
    modos/                 # de dónde salen los temas (hoy: al azar)
    artistas.ts            # lista de bandas
    buscador/ ficha/ intentos/ reproductor/ revelado/ resultados/
  admin/                   # backoffice (en construcción)
```

## Audio y créditos

- Los fragmentos de audio los provee **[Deezer](https://www.deezer.com)** y se reproducen
  directamente desde sus servidores. Este proyecto **no descarga, guarda ni distribuye audio**:
  solo usa metadatos (títulos, artistas, años y links).
- Cada tema tiene un link para escucharlo completo en Deezer y otro para verlo en YouTube.
- Las vistas se obtienen con la API de YouTube (YouTube API Services).
- AdivinameEsta no está afiliado a Deezer. Los temas y nombres de las bandas pertenecen a sus
  respectivos autores y dueños de derechos.
- La mecánica de juego está inspirada en juegos de adivinar canciones como Heardle.

## Autor

Idea y desarrollo: **Matias Godoy**.
