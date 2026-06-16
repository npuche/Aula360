# Aula360

Primera versio local d'una webapp personal per a docents.

## Com obrir-la

Obre `index.html` amb el navegador. No cal instal-lar dependencies ni iniciar cap servidor.

## Direccio de disseny

La pantalla inicial evita el format de dashboard convencional. No hi ha menu superior a l'entrada: nomes el nom discret de l'app i les targetes principals sobre un fons fosc amb accents de color.

- Grups classe
- Pantalles projectables
- Sessions
- Recursos i idees
- Tasques internes

Quan s'entra en una seccio, apareix un retorn minim a l'inici, sense navegacio lateral ni barra de menu completa.

## Que inclou aquest MVP

- Entrada minimalista amb cinc targetes principals.
- Creacio de grups classe i alumnes.
- Llistat d'alumnes compacte en format taula.
- Pestanyes funcionals dins de cada grup: alumnes, distribucions, grups de treball i sessions.
- Distribucions d'aula amb entrada interna, alumnes arrossegables i taula del professor arrossegable.
- Galeria de pantalles amb previsualitzacions petites.
- En clicar una pantalla, editor immersiu a pantalla completa inspirat en Classroom Screen.
- Barra inferior flotant amb widgets inicials.
- Mode projeccio net.
- Planificacio basica de sessions per grup.
- Recursos i tasques internes.
- Persistencia local amb `localStorage`.

## Proxims passos recomanats

1. Fer els widgets arrossegables de veritat.
2. Crear un editor visual de distribucions d'aula.
3. Afegir formularis complets per editar sessions.
4. Separar clarament mode editar i mode projectar dins de cada pantalla.
5. Polir microinteraccions i estat buit de cada seccio.
