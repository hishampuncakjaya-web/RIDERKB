/* 🌧️ Caj hujan hanya jika hujan jelas — app Pelanggan dan tempahan berjadual mesti sepadan. `node tests/hujan.test.js` */
const fs = require('fs'), path = require('path'), { hujanJelas: B } = require('../tempahjadual.js');
const A = new Function(fs.readFileSync(path.join(__dirname, '../../customer.html'), 'utf8').match(/const hujanJelas=.*;/)[0] + 'return hujanJelas')();
let G = 0; const u = (n, c, harap) => { const a = A(c), b = B(c), ok = a === harap && b === harap; if (!ok) G++; console.log(ok ? 'ok' : 'GAGAL', n, a, b); };
u('panas', { interval: 900, precipitation: 0, rain: 0, showers: 0, weather_code: 0 }, false);
u('kod renyai tanpa hujan', { interval: 900, precipitation: 0, weather_code: 51 }, false);
u('renyai 0.1 mm', { interval: 900, precipitation: 0.1, rain: 0.1, weather_code: 51 }, false);
u('0.4 mm', { interval: 900, precipitation: 0.4, showers: 0.4, weather_code: 80 }, false);
u('0.5 mm', { interval: 900, precipitation: 0.5, rain: 0.5, weather_code: 61 }, true);
u('hujan + setempat dijumlah', { interval: 900, rain: 0.3, showers: 0.3, weather_code: 80 }, true);
u('lebat', { interval: 900, precipitation: 4, weather_code: 65 }, true);
u('ribut petir + hujan sikit', { interval: 900, precipitation: 0.1, weather_code: 95 }, true);
u('ribut petir tanpa hujan', { interval: 900, precipitation: 0, weather_code: 95 }, false);
u('selang sejam 1 mm (=0.25/15 min)', { interval: 3600, precipitation: 1, weather_code: 61 }, false);
u('tiada selang → 15 minit', { precipitation: 0.5 }, true);
u('data kosong', undefined, false); u('data rosak', { precipitation: 'x', rain: null }, false);
console.log(G ? 'GAGAL ' + G : 'HUJAN: semua lulus'); process.exit(G ? 1 : 0);
