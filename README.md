# Jaque Mate — ajedrez en línea con salas privadas (MVP)

Primera versión jugable de **Jaque Mate**: creas una sala privada, compartes el
enlace o el código, y un amigo entra desde otro dispositivo para jugar contigo
en tiempo real. La interfaz está en **español e inglés** (botón ES/EN arriba a
la derecha), pensando en público de ambos idiomas.

> ⚠️ Esto es un MVP que corre en tu computadora. **Todavía no está publicado en
> internet.** Más abajo está la lista de lo que falta para publicarlo y las
> decisiones que hay que tomar antes (proveedor de hosting y posibles costos).

## Qué incluye esta versión

- Crear una sala privada con código de 6 caracteres y enlace de invitación
  (`/?sala=CODIGO`), con botones para copiar el enlace o compartirlo.
- Unirse como segundo jugador desde otro teléfono o computadora, sin cuenta.
- Asignación de colores (quien crea la sala juega con blancas), nombres
  personalizados y tablero orientado según tu color.
- Sincronización en tiempo real entre los dos clientes (Server-Sent Events).
- Reglas completas validadas **en el servidor**: jugadas legales, jaque, jaque
  mate, rey ahogado, enroque (incluido no enrocar atravesando jaque), captura
  al paso, coronación con elección de pieza, tablas por regla de los 50
  movimientos y por material insuficiente.
- Historial de jugadas en notación española (en inglés se muestra la notación
  inglesa), última jugada resaltada y destinos posibles al tocar una pieza.
- Ofrecer/aceptar/rechazar tablas, rendirse y revancha con intercambio de
  colores (ambos deben aceptar).
- Indicador de conexión del rival y reconexión: si se te cierra la página o se
  cae la conexión, al volver con el mismo enlace recuperas tu lugar en la sala.
- Interfaz móvil primero, en español e inglés.

## Qué NO incluye todavía (a propósito)

- Cuentas de usuario, perfiles, ranking/Elo ni emparejamiento público.
- Reloj de partida, chat, espectadores ni torneos.
- Pagos, suscripciones ni anuncios. Nada de flujos de pago simulados: eso se
  añade cuando haya un proveedor elegido y aprobado.
- Persistencia: las salas viven en la memoria del servidor. Si el servidor se
  reinicia, las partidas en curso se pierden, y las salas inactivas se borran
  a las 6 horas.

## Cómo correrlo localmente

Requisito: Node.js 18 o superior. No hay dependencias que instalar (solo se
usa la biblioteca estándar de Node).

```bash
cd ~/workspace/ajedrez-online
npm start            # escucha en http://localhost:3000
```

Abre `http://localhost:3000` en el navegador, crea una sala y abre el enlace
de invitación en otra ventana (o en tu teléfono, si está en la misma red Wi-Fi
y usas la IP local de la computadora en vez de `localhost`) para probar los dos
lados.

Para cambiar el puerto: `PORT=8080 npm start`.

### Pruebas

```bash
npm test
```

Las pruebas automatizadas cubren el motor de ajedrez (jugadas legales con
perft 20/400/8902, mate, enroque, captura al paso, coronación, rey ahogado,
piezas clavadas) y un flujo simulado de dos clientes contra el servidor real
(crear sala, unirse, sincronizar una jugada por SSE, rechazar jugada ilegal y
fuera de turno, reconexión, tablas, revancha y rendición).

## Arquitectura

```
ajedrez-online/
├── server.js          Servidor HTTP + SSE, salas en memoria, validación
├── chess.js           Motor de ajedrez (servidor y navegador comparten código)
├── public/
│   ├── index.html     Página (textos con data-i18n)
│   ├── app.js         Cliente: tablero, salas, ES/EN, reconexión
│   └── styles.css     Estilos (móvil primero)
├── test/              Pruebas con el test runner de Node
└── package.json       Sin dependencias
```

- El servidor es la autoridad: cada jugada se valida contra las reglas antes
  de aceptarse, así un cliente modificado no puede hacer trampa con jugadas
  ilegales ni mover fuera de turno.
- Cada jugador recibe un token secreto al entrar; el estado que se envía a un
  jugador nunca incluye el token del rival.
- La sincronización usa Server-Sent Events (conexión abierta servidor →
  navegador) con latido periódico; el navegador reintenta solo si se cae.

## Lo que falta para ponerlo en internet público

Nada de esto está contratado ni publicado todavía. Para dar el paso haría
falta decidir y aprobar, en orden:

1. **Hosting**: una cuenta en un proveedor que corra Node.js (por ejemplo, un
   servicio de aplicaciones tipo Render/Railway/Fly.io o un servidor virtual).
   Algunos tienen planes gratuitos con límites y otros cobran mensualidad; hay
   que revisar precios y condiciones vigentes en el momento de elegir, porque
   cambian. **No se debe contratar nada sin tu aprobación del proveedor y del
   costo.**
2. **Dominio (opcional pero recomendado)**: el nombre de trabajo es
   **Jaque Mate**. Ojo: no afirmamos que ningún dominio concreto esté
   disponible; hay que comprobar la disponibilidad (y el precio de registro y
   renovación) de las variantes que te gusten —por ejemplo con distintas
   terminaciones o añadiendo una palabra— antes de publicar. El dominio que
   consideraste antes, checkmate.com, ya parece estar en uso por otro sitio de
   ajedrez.
3. **HTTPS**: certificado TLS para que el enlace sea seguro (la mayoría de los
   hostings lo incluyen y renuevan automáticamente; con dominio propio se
   configura una vez).
4. **Persistencia para producción**: hoy las salas viven en memoria. Para un
   sitio real conviene una base de datos (partidas, usuarios) o al menos
   aceptar que un reinicio corta las partidas. También límites de velocidad y
   protección básica contra abuso si el sitio es público.
5. **Cuentas y moderación (si se abre al público)**: registro de usuarios,
   recuperación de contraseña, normas de uso, y herramientas para bloquear
   cuentas abusivas. Para salas privadas entre amigos no es imprescindible al
   principio.
6. **Legal y privacidad**: términos de uso y aviso de privacidad, sobre todo
   si habrá cuentas, anuncios o cobros, y según el país desde el que operes.

Un camino razonable: primero publicar esta versión de salas privadas en un
hosting sencillo, probarla con amigos de verdad, y solo después invertir en
cuentas, emparejamiento público y monetización.

## Opciones realistas de ingresos (sin promesas)

Generar ingresos con un sitio de ajedrez es posible, pero **depende del
tráfico y de que la gente vuelva**; no es automático ni está garantizado.

La ruta elegida para Jaque Mate (decisión de Javier, 2026-12-12) es
**gratis con anuncios + premium pagado sin anuncios**:

1. **Juego en línea gratis con anuncios** (esta versión de salas privadas, y
   más adelante emparejamiento público) para atraer jugadores en español e
   inglés y que vuelvan. Los anuncios van solo en la versión gratuita.
2. **Clases pagadas**: lecciones grabadas dentro de la web (decisión de
   Javier, 2026-12-12; no clases en vivo como plan principal), en español e
   inglés. Suele ser lo que mejor convierte con una audiencia pequeña pero
   fiel, y aprovecha que el sitio ya es bilingüe.
3. **Torneos pagados**: inscripciones a torneos, con o sin premios. Requiere
   reglas claras, medidas anti-trampas y revisar la normativa local sobre
   premios en dinero antes de cobrar inscripciones.

La versión **premium se cobra** e incluye lecciones grabadas, torneos y
jugar sin anuncios; como complemento posible, análisis de partidas y
lecciones avanzadas.

Cualquiera de estas vías requiere además un procesador de pagos (con su
registro, verificación de identidad y comisiones) y cumplir obligaciones
fiscales según tu país. Por eso el MVP no incluye pagos: primero validar que
la gente juega, luego elegir modelo y proveedor con números reales.

## Próximo paso

Decidir **dónde publicarlo**: elegir proveedor de hosting (y si se compra un
dominio), revisar su costo vigente y aprobarlo. Con eso se puede desplegar
esta misma carpeta tal cual, porque no tiene dependencias: en la mayoría de
los hostings basta con `npm start` y la variable `PORT` que ellos asignan.
