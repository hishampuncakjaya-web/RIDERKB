# Pustaka pihak ketiga (dihoskan sendiri) — Customer App

Tujuan: membuang pergantungan skrip pihak ketiga semasa runtime, supaya CSP boleh hanya membenarkan `script-src 'self'`
(kecuali hos pangkalan data Firebase untuk *long-polling* dan `apis.google.com` untuk log masuk Google/Apple).

| Pustaka | Versi | Sumber | Lesen |
|---|---|---|---|
| Firebase JS SDK (compat: app, auth, database, functions) | 10.12.2 | npm `firebase@10.12.2` (binaan CDN rasmi yang dibungkus dalam pakej) | Apache-2.0 |
| Leaflet | 1.9.4 | npm `leaflet@1.9.4` `dist/` | BSD-2-Clause |

Fail **tidak diubah** daripada sumber. App Check (`firebase-app-check-compat.js`) sengaja tidak dimuatkan sehingga D11 (kunci belum ada); kod app menyemak `firebase.appCheck` sebelum menggunakannya.

Kemas kini versi: muat turun pakej npm versi baharu, salin fail yang sama, kemas kini jadual SHA-256 di bawah, naikkan versi cache `customer-app/sw.js`, dan jalankan `node customer-app/tests/vendor-check.js`.

## SHA-256 (disemak oleh `customer-app/tests/vendor-check.js`)
```
230b83112d6f21e3fba7524e2f24111c7b68cde7d9b8ff46065f484779ebf59d  firebase/10.12.2/LICENSE.txt
24a1fd90a9424647636669f59013201ba385eff82a58f88c76a7d400d4d71139  firebase/10.12.2/firebase-app-compat.js
277f6ef70525168247921e7a51fe995ecc66f9c3cf56c97f0d2bc262f74b5906  firebase/10.12.2/firebase-auth-compat.js
274e3b01a7b86dc52441f9d0980ba765b7df6e5eff6e2d05a5ae62980140eca8  firebase/10.12.2/firebase-database-compat.js
cfea1ff0fcd0399abc8aa89dc395c3faf127a92e751cb38bc57c623b68d9e5da  firebase/10.12.2/firebase-functions-compat.js
53e8dc25862014e4324741ca18fbe3611e11d42ef69f59f86ea8c5389647d4cb  leaflet/1.9.4/LICENSE
066daca850d8ffbef007af00b06eac0015728dee279c51f3cb6c716df7c42edf  leaflet/1.9.4/images/layers-2x.png
1dbbe9d028e292f36fcba8f8b3a28d5e8932754fc2215b9ac69e4cdecf5107c6  leaflet/1.9.4/images/layers.png
00179c4c1ee830d3a108412ae0d294f55776cfeb085c60129a39aa6fc4ae2528  leaflet/1.9.4/images/marker-icon-2x.png
574c3a5cca85f4114085b6841596d62f00d7c892c7b03f28cbfa301deb1dc437  leaflet/1.9.4/images/marker-icon.png
264f5c640339f042dd729062cfc04c17f8ea0f29882b538e3848ed8f10edb4da  leaflet/1.9.4/images/marker-shadow.png
a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6  leaflet/1.9.4/leaflet.css
db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a  leaflet/1.9.4/leaflet.js
```
