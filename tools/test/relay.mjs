// 手元の仲介サーバー。PeerJS は 9010、MQTT は 9011。ふたり用の試験が自分で立ち上げる(hands.py の relay)
//   CS_LIB=<node_modules> node relay.mjs      peer、ws、aedes が要る
import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module';
const lib = path.resolve(process.env.CS_LIB || 'node_modules'), req = createRequire(path.join(lib, '..', 'x.js')), { PeerServer } = req('peer'), { WebSocketServer, createWebSocketStream } = req('ws'), at = path.join(lib, 'aedes');
const { Aedes } = await import(path.join(at, JSON.parse(fs.readFileSync(path.join(at, 'package.json'))).main || 'aedes.js')), a = Aedes.createBroker ? await Aedes.createBroker() : new Aedes();
PeerServer({ port: 9010, path: '/', host: '127.0.0.1' }); const s = http.createServer(), w = new WebSocketServer({ server: s, handleProtocols: p => p.has('mqtt') ? 'mqtt' : false }); w.on('connection', (c, r) => a.handle(createWebSocketStream(c), r)); s.listen(9011, '127.0.0.1', () => console.log('mqtt 9011'));
