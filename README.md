# Radyo

[Radio Browser API](https://www.radio-browser.info/) tabanlı, Electron ile yazılmış masaüstü radyo uygulaması. Dünyanın dört bir yanındaki binlerce internet radyosunu arayıp dinleyebilir, favorilerinizi kaydedebilirsiniz.

## Özellikler

- 📻 **Popüler istasyonlar** — en çok oylanan 100 radyoyu listeler
- 🔍 **Arama** — isme göre istasyon arama, ülkeye göre filtreleme
- ⭐ **Favoriler** — beğendiğiniz istasyonları kaydedin (yerel olarak `localStorage`'da saklanır)
- 🎚️ **Oynatıcı** — oynat/duraklat, ses seviyesi, şu an çalan istasyon bilgisi ve logosu
- 🔁 **Dayanıklı API** — birden fazla Radio Browser sunucusu arasında otomatik geçiş (biri çökerse diğerine)
- 🧹 Yinelenen istasyonları otomatik ayıklama

## Kurulum

Gereksinim: [Node.js](https://nodejs.org/)

```bash
git clone https://github.com/muhammednazlier/radyo-app.git
cd radyo-app
npm install
```

## Çalıştırma

```bash
npm start
```

## Dağıtım (Windows kurulum paketi)

```bash
npm run dist
```

`electron-builder` ile `dist/` klasörüne NSIS tabanlı Windows kurulum dosyası üretir.

## Teknolojiler

- [Electron](https://www.electronjs.org/) — masaüstü uygulama çatısı
- [Radio Browser API](https://www.radio-browser.info/) — açık istasyon veritabanı
- Saf HTML / CSS / JavaScript — çerçeve kullanılmadı

## Lisans

MIT
