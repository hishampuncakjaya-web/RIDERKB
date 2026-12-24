/* MRKVidFix — baiki fail video dari MediaRecorder supaya tempoh penuh dibaca oleh WhatsApp / TikTok / galeri.
   Masalah: MediaRecorder menghasilkan MP4 berfragmen (moov tanpa tempoh) atau WebM tanpa Duration. Sesetengah app
   (cth. WhatsApp) hanya membaca fragmen pertama → video jadi ~3 saat.
   Penyelesaian (dalam telefon, tiada pelayan, tiada kos):
   - MP4 berfragmen → disusun semula menjadi MP4 biasa (moov lengkap: stts/stsz/stsc/stco/stss/ctts + tempoh).
   - WebM → masukkan elemen Duration ke dalam Segment Info.
   Jika apa-apa gagal, fail asal dipulangkan (tidak pernah merosakkan video). */
(function (g) {
  'use strict';
  var u32 = function (b, o) { return ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; };
  var u64 = function (b, o) { return u32(b, o) * 4294967296 + u32(b, o + 4); };
  var s32 = function (b, o) { var v = u32(b, o); return v > 0x7fffffff ? v - 4294967296 : v; };
  var typ = function (b, o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); };
  var CONT = { moov: 1, trak: 1, mdia: 1, minf: 1, stbl: 1, dinf: 1, edts: 1, moof: 1, traf: 1, mvex: 1 };

  function boxes(b, s, e) {
    var out = [], o = s;
    while (o + 8 <= e) {
      var sz = u32(b, o), t = typ(b, o + 4), h = 8;
      if (sz === 1) { sz = u64(b, o + 8); h = 16; } else if (sz === 0) sz = e - o;
      if (sz < h || o + sz > e) break;
      var bx = { t: t, s: o, e: o + sz, h: h };
      if (CONT[t]) bx.c = boxes(b, o + h, o + sz);
      out.push(bx); o += sz;
    }
    return out;
  }
  var find = function (L, t) { for (var i = 0; i < (L || []).length; i++) if (L[i].t === t) return L[i]; return null; };
  var all = function (L, t) { return (L || []).filter(function (x) { return x.t === t; }); };

  /* penulis kotak */
  function W() { this.a = []; this.n = 0; }
  W.prototype.raw = function (u8) { this.a.push(u8); this.n += u8.length; };
  var be = function (n, v) { var r = new Uint8Array(n); for (var i = n - 1; i >= 0; i--) { r[i] = v % 256; v = Math.floor(v / 256); } return r; };
  var cat = function (L) { var n = 0; L.forEach(function (x) { n += x.length; }); var r = new Uint8Array(n), o = 0; L.forEach(function (x) { r.set(x, o); o += x.length; }); return r; };
  var box = function (t, parts) { var body = cat(parts); return cat([be(4, body.length + 8), new Uint8Array([t.charCodeAt(0), t.charCodeAt(1), t.charCodeAt(2), t.charCodeAt(3)]), body]); };
  var full = function (t, v, f, parts) { return box(t, [new Uint8Array([v]), be(3, f)].concat(parts)); };
  var arr = function (vals, n) { var r = new Uint8Array(vals.length * n); vals.forEach(function (v, i) { r.set(be(n, v < 0 ? v + 4294967296 : v), i * n); }); return r; };

  function fixMp4(b, durSec) {
    var top = boxes(b, 0, b.length), moov = find(top, 'moov');
    if (!moov || !find(moov.c, 'mvex')) return null;                  // bukan berfragmen → tiada perubahan
    var trex = {}; all(find(moov.c, 'mvex').c, 'trex').forEach(function (x) { var o = x.s + x.h + 4; trex[u32(b, o)] = { dur: u32(b, o + 8), size: u32(b, o + 12), flags: u32(b, o + 16) }; });
    var T = {};                                                          // track_id → senarai sampel
    all(top, 'moof').forEach(function (mf) {
      all(mf.c, 'traf').forEach(function (tf) {
        var hd = find(tf.c, 'tfhd'); if (!hd) return;
        var o = hd.s + hd.h, fl = u32(b, o) & 0xffffff, id = u32(b, o + 4), p = o + 8, base = mf.s, dx = trex[id] || { dur: 0, size: 0, flags: 0 };
        var dDur = dx.dur, dSize = dx.size, dFl = dx.flags;
        if (fl & 1) { base = u64(b, p); p += 8; } if (fl & 2) p += 4;
        if (fl & 8) { dDur = u32(b, p); p += 4; } if (fl & 0x10) { dSize = u32(b, p); p += 4; } if (fl & 0x20) { dFl = u32(b, p); p += 4; }
        var L = T[id] || (T[id] = []);
        all(tf.c, 'trun').forEach(function (tr) {
          var q = tr.s + tr.h, v = b[q], f = u32(b, q) & 0xffffff, n = u32(b, q + 4), r = q + 8, off = base, ff = null;
          if (f & 1) { off = base + s32(b, r); r += 4; } if (f & 4) { ff = u32(b, r); r += 4; }
          for (var i = 0; i < n; i++) {
            var sd = dDur, ss = dSize, sf = i === 0 && ff != null ? ff : dFl, ct = 0;
            if (f & 0x100) { sd = u32(b, r); r += 4; } if (f & 0x200) { ss = u32(b, r); r += 4; } if (f & 0x400) { sf = u32(b, r); r += 4; } if (f & 0x800) { ct = v ? s32(b, r) : u32(b, r); r += 4; }
            if (off + ss > b.length) return;
            L.push({ o: off, z: ss, d: sd, k: !(sf & 0x10000), c: ct }); off += ss;
          }
        });
      });
    });
    var mvhd = find(moov.c, 'mvhd'), mts = u32(b, mvhd.s + mvhd.h + (b[mvhd.s + mvhd.h] ? 20 : 12));
    var traks = all(moov.c, 'trak'); if (!traks.length) return null;
    var info = traks.map(function (tk) {
      var th = find(tk.c, 'tkhd'), id = u32(b, th.s + th.h + (b[th.s + th.h] ? 20 : 12)), md = find(tk.c, 'mdia'), mh = find(md.c, 'mdhd');
      var ts = u32(b, mh.s + mh.h + (b[mh.s + mh.h] ? 20 : 12)), S = T[id] || [], tot = 0; S.forEach(function (x) { tot += x.d; });
      return { tk: tk, id: id, ts: ts, S: S, tot: tot, vid: !!find(find(md.c, 'minf').c, 'vmhd') };
    }).filter(function (x) { return x.S.length; });
    if (!info.length) return null;

    var copy = function (x) { return b.subarray(x.s, x.e); };
    var setDur = function (x, verOff, dur) {                            // salin kotak penuh & tulis tempoh baharu
      var c = new Uint8Array(copy(x)), o = x.h, v = c[o];
      if (v) c.set(be(8, dur), o + 4 + 8 + 8 + 4 + verOff); else c.set(be(4, dur), o + 4 + 4 + 4 + 4 + verOff);
      return c;
    };
    var movDur = 0;
    info.forEach(function (t) { t.mdur = Math.round(t.tot * mts / t.ts); if (t.mdur > movDur) movDur = t.mdur; });
    var stbl = function (t, chunkOff) {
      var st = find(find(find(t.tk.c, 'mdia').c, 'minf').c, 'stbl'), parts = [copy(find(st.c, 'stsd'))];
      var runs = []; t.S.forEach(function (x) { var l = runs[runs.length - 1]; if (l && l[1] === x.d) l[0]++; else runs.push([1, x.d]); });
      parts.push(full('stts', 0, 0, [be(4, runs.length), arr([].concat.apply([], runs), 4)]));
      if (t.S.some(function (x) { return x.c; })) { var cr = []; t.S.forEach(function (x) { var l = cr[cr.length - 1]; if (l && l[1] === x.c) l[0]++; else cr.push([1, x.c]); }); parts.push(full('ctts', 1, 0, [be(4, cr.length), arr([].concat.apply([], cr), 4)])); }
      if (t.vid && t.S.some(function (x) { return !x.k; })) { var ks = []; t.S.forEach(function (x, i) { if (x.k) ks.push(i + 1); }); parts.push(full('stss', 0, 0, [be(4, ks.length), arr(ks, 4)])); }
      parts.push(full('stsc', 0, 0, [be(4, 1), arr([1, t.S.length, 1], 4)]));
      parts.push(full('stsz', 0, 0, [be(4, 0), be(4, t.S.length), arr(t.S.map(function (x) { return x.z; }), 4)]));
      parts.push(full('stco', 0, 0, [be(4, 1), be(4, chunkOff)]));
      return box('stbl', parts);
    };
    var rebuild = function (x, t, off) {                                 // bina semula hierarki trak
      if (x.t === 'tkhd') return setDur(x, 4, t.mdur);                  // tkhd: track_ID(4) sebelum reserved → tempoh
      if (x.t === 'mdhd') return setDur(x, 0, t.tot);
      if (x.t === 'stbl') return stbl(t, off);
      if (x.c) return box(x.t, x.c.map(function (y) { return rebuild(y, t, off); }));
      return copy(x);
    };
    var mkMoov = function (offs) {
      var parts = [];
      moov.c.forEach(function (x) {
        if (x.t === 'mvex') return;
        if (x.t === 'mvhd') return parts.push(setDur(x, 0, movDur));
        if (x.t === 'trak') { var t = info.filter(function (q) { return q.tk === x; })[0]; if (t) parts.push(rebuild(x, t, offs[info.indexOf(t)])); return; }
        parts.push(copy(x));
      });
      return box('moov', parts);
    };
    var ftyp = find(top, 'ftyp'), head = ftyp ? copy(ftyp) : new Uint8Array(0);
    var sizes = info.map(function (t) { var n = 0; t.S.forEach(function (x) { n += x.z; }); return n; });
    var mlen = mkMoov(info.map(function () { return 0; })).length, dataTot = sizes.reduce(function (a, c) { return a + c; }, 0);
    if (dataTot + 8 > 4294967295) return null;
    var p = head.length + mlen + 8, offs = sizes.map(function (z) { var r = p; p += z; return r; });
    var out = new Uint8Array(head.length + mlen + 8 + dataTot), o = 0;
    out.set(head, o); o += head.length; out.set(mkMoov(offs), o); o += mlen;
    out.set(be(4, dataTot + 8), o); out.set([109, 100, 97, 116], o + 4); o += 8;
    info.forEach(function (t) { t.S.forEach(function (x) { out.set(b.subarray(x.o, x.o + x.z), o); o += x.z; }); });
    return out;
  }

  /* WebM: tambah Duration (0x4489, float64, unit TimecodeScale) dalam Segment>Info */
  function vint(b, o) { var f = b[o], l = 1, m = 0x80; while (l <= 8 && !(f & m)) { l++; m >>= 1; } if (l > 8) return null; var v = f & (m - 1), unk = v === m - 1; for (var i = 1; i < l; i++) { v = v * 256 + b[o + i]; if (b[o + i] !== 255) unk = false; } return { l: l, v: v, unk: unk }; }
  function eid(b, o) { var f = b[o], l = 1, m = 0x80; while (l <= 4 && !(f & m)) { l++; m >>= 1; } var v = 0; for (var i = 0; i < l; i++) v = v * 256 + b[o + i]; return { l: l, v: v }; }
  function fixWebm(b, durSec) {
    var o = 0, id = eid(b, o), sz = vint(b, o + id.l); if (id.v !== 0x1A45DFA3) return null;
    o += id.l + sz.l + sz.v; id = eid(b, o); if (id.v !== 0x18538067) return null;
    var ssz = vint(b, o + id.l), segStart = o + id.l + ssz.l, segEnd = ssz.unk ? b.length : segStart + ssz.v;
    for (var p = segStart; p < segEnd;) {
      var e = eid(b, p), s = vint(b, p + e.l); if (!s) return null;
      var ds = p + e.l + s.l, de = ds + s.v;
      if (e.v === 0x1549A966) {
        var scale = 1000000, has = false;
        for (var q = ds; q < de;) { var e2 = eid(b, q), s2 = vint(b, q + e2.l), d2 = q + e2.l + s2.l; if (e2.v === 0x2AD7B1) { scale = 0; for (var k = 0; k < s2.v; k++) scale = scale * 256 + b[d2 + k]; } if (e2.v === 0x4489) has = true; q = d2 + s2.v; }
        if (has) return null;
        var f = new DataView(new ArrayBuffer(8)); f.setFloat64(0, durSec * 1e9 / scale);
        var add = cat([new Uint8Array([0x44, 0x89, 0x88]), new Uint8Array(f.buffer)]), nl = s.v + add.length;
        var szb = new Uint8Array(8); szb[0] = 1; for (var j = 7, v = nl; j >= 1; j--) { szb[j] = v % 256; v = Math.floor(v / 256); }   // saiz 8 bait
        var outSeg = ssz.unk ? null : ssz;
        var res = cat([b.subarray(0, p + e.l), szb, b.subarray(ds, de), add, b.subarray(de)]);
        if (outSeg) {                                                    // Segment bersaiz tetap → kemas kini saiznya
          var nv = ssz.v + (8 - s.l) + add.length, so = o + id.l; if (ssz.l < 8 && nv >= Math.pow(2, 7 * ssz.l) - 1) return null;
          for (var z = ssz.l - 1, w = nv; z >= 0; z--) { res[so + z] = z === 0 ? (w % 256) | (0x80 >> (ssz.l - 1)) : w % 256; w = Math.floor(w / 256); }
        }
        return res;
      }
      if (s.unk) return null; p = de;
    }
    return null;
  }

  function fixBytes(u8, durSec, type) {
    try { var r = /webm/.test(type || '') ? fixWebm(u8, durSec) : fixMp4(u8, durSec); return r || u8; } catch (e) { return u8; }
  }
  function fix(blob, durSec) {
    if (!blob || !blob.arrayBuffer) return Promise.resolve(blob);
    return blob.arrayBuffer().then(function (ab) { var r = fixBytes(new Uint8Array(ab), durSec, blob.type); return r.length === ab.byteLength && r.buffer === ab ? blob : new Blob([r], { type: blob.type }); }).catch(function () { return blob; });
  }
  g.MRKVidFix = { fix: fix, fixBytes: fixBytes };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.MRKVidFix;
})(typeof window !== 'undefined' ? window : globalThis);
