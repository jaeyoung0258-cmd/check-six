'use strict';
/* 地上と海の標的(ground.js, groundkit.js, groundfx.js)を読まない版(ポータル版)で、代わりに置く空の返事。비행 일지 は本物を読むので、このファイルは要らない */
const onSurf = NO, ORDS = {}, RACKS = {}, GROUND = { S: {}, on: NO, aiming: NO, event: NO, hud: NO, advise: () => null, begin: NOOP, clear: NOOP, unview: NOOP, fell: NOOP };
