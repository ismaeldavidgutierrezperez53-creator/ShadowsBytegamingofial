# Shadow Evolution — primera fase
La rama conserva los módulos existentes. Añade un centro de accesos en inicio y cuenta, búsqueda por nombre y palabras clave de las secciones visibles, diseño adaptable y enlaces oficiales de Twitch/Kick. No consulta estado en vivo ni busca contenidos de la base de datos. No modifica datos ni permisos.

## Inventario y próximas verificaciones
- RPG: shadow-universe.js, shadow-dungeons.js, shadow-world-bosses.js, shadow-pets.js, shadow-cards.js, shadow-player-market.js, shadow-legendary-missions.js, shadow-guild-wars.js. Reutilizar rangos y XP; confirmar economía existente antes de introducir otra moneda.
- Social: community-stories.js, community-reels.js, supabase-client.js (seguimientos, grupos, publicaciones), módulos de perfiles e insignias. Verificar amistad bilateral y alianzas antes de ampliar; no asumir que seguir equivale a amistad.
- Gaming: shadow-arcade.js, shadow-academy.js, shadow-arena.js, shadow-recruitment.js, release-calendar.js y community-tournaments-v9.js. Validar ligas y batallas de personajes.
- Seguridad: admin.js, role-management.js, member-moderation.js, appeals.js, shadow-sentinel.js, profile-backup.js. Exportar perfiles no equivale a respaldo de base de datos.

## Pruebas previas a publicación
1. Probar inicio, cuenta, búsqueda (acentos, teclado, sin resultados), menú móvil 320/390 px y navegación atrás/adelante.
2. Probar como invitado, miembro, moderador y admin; las rutas ocultas no deben aparecer en los accesos ni búsquedas.
3. Probar PWA y actualización de caché en una instalación existente; verificar que CSS y JS nuevos se descargan.
4. Comprobar noticias, inicio de sesión, perfiles, mensajes y módulos RPG existentes.
5. En proyecto Supabase de pruebas, revisar RLS y grants de tablas y storage, RPC de economía (transacciones atómicas, idempotencia), expiración de historias, pertenencia a grupos privados, límites antispam y permisos de moderación. Probar acceso cruzado con dos usuarios. No confiar en controles de interfaz como autorización.
6. Confirmar copias de seguridad de base de datos y prueba de restauración. No aplicar migraciones en producción hasta contar con copia y pruebas.
7. No almacenar claves service_role ni tokens de plataformas en el frontend. Para estado en directo usar backend autorizado y verificar API de cada plataforma.

Esta fase no certifica el estado de seguridad de Supabase ni implementa todas las funciones solicitadas; requiere revisión y pruebas de navegador antes de fusionar.

## Fase 3 — Shadow Social
Se añade shadow-evolution-social.js y una migración independiente shadow-evolution-friendships.sql. No se aplica automáticamente. Probar primero en staging: solicitudes cruzadas, aceptación exclusiva por destinatario, cancelación por emisor, eliminación por ambas partes, bloqueos, perfiles privados, límites diarios, sesión cerrada y acceso directo a tablas denegado. Verificar restricciones de cuentas sancionadas e integrar la comprobación de elegibilidad existente antes de producción. Revisar si bloquear debe eliminar definitivamente una amistad; la versión propuesta oculta la relación mientras exista el bloqueo. Los módulos de historias, reels, perfiles, insignias, grupos y alianzas RPG se reutilizan sin cambios en permisos. Alianzas entre comunidades externas no implementadas.

## Fase 4 — Shadow Play
Añade shadow-evolution-gaming.js al centro anime-gaming: quiz local, memoria, reflejos, enlaces a reclutamiento, academia, arena y torneos; reproductores Twitch/Kick bajo acción explícita. Las prácticas no conceden XP. polls.js filtra la categoría personajes reutilizando el voto existente; no crea encuestas por sí solo. release-calendar.js exporta eventos .ics con fecha conocida (anime: 30 minutos orientativos; juegos sin hora: día completo). community-tournaments-v9.js admite acceso directo a la lista existente. No se crean ligas nuevas ni se consulta el estado de emisión. Verificar en navegador los minijuegos, navegación por teclado, visibilidad por rol, votos y recompensas existentes, importación ICS con acentos y zonas horarias, reproductores y caché PWA. Confirmar configuración de privacidad y consentimiento de terceros antes de producción. No requiere migraciones nuevas de base de datos.

## Fase 5 — Shadow Security
Añade shadow-evolution-security.js: centro administrativo de solo lectura, doble comprobación de cargo, actividad reciente filtrable y métricas agregadas de antispam. Reutiliza sanciones, apelaciones, roles y Sentinel; no cambia los permisos existentes. La migración de amistades incorpora comprobación de suspensiones y expulsiones activas, cuota propia y resumen agregado para administradores. No ejecutar en producción sin validar el esquema y los permisos en staging.

### Copias de seguridad y restauración
1. En el dashboard privado de Supabase, verificar plan, retención y fecha de la última copia de PostgreSQL. Habilitar PITR si procede y está disponible.
2. Crear una copia previa a migraciones mediante los mecanismos oficiales del proyecto. Conservarla cifrada, fuera del repositorio público, con acceso limitado. Respaldar también los archivos de Storage por separado: una copia SQL no contiene sus binarios. Documentar configuración de Auth, Edge Functions y tareas programadas sin publicar secretos.
3. Restaurar en un entorno aislado, validar autenticación, recuentos, políticas, objetos de Storage, economía y relaciones. Documentar fecha, resultado y responsable. No restaurar sobre producción para probar.
4. Acordar objetivos de recuperación, retención y frecuencia. No considerar ninguna copia realizada o verificada hasta comprobar una restauración.

### Auditoría antes de publicar
Ejecutar shadow-evolution-security-audit.sql como administrador de staging; revisar tablas sin RLS, políticas, grants, funciones SECURITY DEFINER, vistas y buckets. Los resultados son privados. Probar como anon, dos miembros distintos, miembro sancionado, moderador y administrador. Verificar límites de amistad simultáneos, no acceso directo a tablas de amistad, separación de usuarios, bloqueo, permisos de grupos y expiración de historias. Revisar funciones Edge existentes y sus comprobaciones de identidad y cargo. No se ha ejecutado el SQL ni realizado copia real; la auditoría de producción no está certificada.
