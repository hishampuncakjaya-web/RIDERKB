# E-mel automatik Firebase (Hook → Problem → Agitate → Relatable → Solution → CTA)

E-mel ini dihantar oleh Firebase, bukan oleh kod app. Tuan menampalnya sekali sahaja:
**Firebase Console → Authentication → Templates**. Jangan ubah `%LINK%`, `%EMAIL%`, `%DISPLAY_NAME%` atau `%NEW_EMAIL%`; Firebase mengisinya sendiri.

Bagi semua templat: **Sender name** `MYRIDERKU`, **Reply to** `ohmyriderku@gmail.com`.

## 1. Password reset (Tetapan semula kata laluan)

**Subject**

```
Terlupa kata laluan? Jom masuk semula ke MYRIDERKU
```

**Message**

```html
<p>Salam sejahtera 🤍</p>
<p><b>Terlupa kata laluan? Tak mengapa.</b></p>
<p>Akaun %EMAIL% belum dapat dibuka tanpa kata laluan yang betul. Pesanan, kedai atau tugasan anda pun mungkin tertangguh. Semua orang pernah terlupa, dan ini bukan salah anda.</p>
<p>Tetapkan kata laluan baharu melalui pautan ini:</p>
<p><a href="%LINK%"><b>Tetapkan kata laluan baharu</b></a></p>
<p>Jika anda tidak memintanya, abaikan sahaja e-mel ini. Kata laluan anda tidak berubah. Kami tidak pernah meminta kata laluan atau kod OTP anda.</p>
<p>Perlukan bantuan? Balas e-mel ini atau WhatsApp 011-3990 0099.</p>
<p>Salam sayang,<br>Pasukan MYRIDERKU</p>
```

## 2. Email address verification (Pengesahan e-mel)

**Subject**

```
Satu langkah lagi: sahkan e-mel MYRIDERKU anda
```

**Message:** Firebase biasanya mengunci isi templat ini untuk mencegah spam ("the message can't be edited"). Jika ruangannya boleh diedit, tampal:

```html
<p>Salam sejahtera %DISPLAY_NAME% 🤍</p>
<p><b>Satu langkah lagi untuk menjaga akaun anda.</b></p>
<p>E-mel anda belum disahkan. Jika tersilap ejaan, pautan untuk memulihkan akaun mungkin tidak sampai kepada anda. Ramai yang tersilap menaip e-mel, jadi kami bantu menyemaknya.</p>
<p>Sahkan bahawa e-mel ini milik anda:</p>
<p><a href="%LINK%"><b>Sahkan e-mel saya</b></a></p>
<p>Jika anda tidak mendaftar, abaikan sahaja e-mel ini.</p>
<p>Salam sayang,<br>Pasukan MYRIDERKU</p>
```

## 3. Email address change (E-mel akaun ditukar)

**Subject**

```
E-mel akaun MYRIDERKU anda ditukar. Adakah ini anda?
```

**Message** (jika boleh diedit):

```html
<p>Salam sejahtera %DISPLAY_NAME% 🤍</p>
<p><b>Adakah anda yang menukar e-mel akaun ini?</b></p>
<p>E-mel log masuk anda telah ditukar kepada %NEW_EMAIL%. Jika bukan anda yang menukarnya, orang lain mungkin dapat memasuki akaun anda. Sesiapa pun akan risau, dan perkara ini boleh dibetulkan.</p>
<p>Jika bukan anda, pulihkan e-mel asal melalui pautan ini:</p>
<p><a href="%LINK%"><b>Pulihkan e-mel asal</b></a></p>
<p>Jika memang anda, tiada apa yang perlu dibuat. Perlukan bantuan? Hubungi 011-3990 0099.</p>
<p>Salam sayang,<br>Pasukan MYRIDERKU</p>
```

## Selepas menampal
1. Tekan **Save** pada setiap templat.
2. Dalam app, tekan **Lupa kata laluan?** dengan akaun ujian sendiri.
3. Semak e-mel sampai (termasuk folder Spam) dan pautannya berfungsi.
