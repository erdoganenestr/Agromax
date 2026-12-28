# AgroMax OS · v2

Bağımsız Next.js uygulaması. GitHub Pages için taban yol `/Agromax` olarak ayarlandı. Mevcut Vite uygulaması depo kökünde ayrı çalışır.

## Geliştirme ve üretim

Node.js 24 ile bu dizinde çalıştırın.

```sh
npm ci
npm run dev
```

http://localhost:3000/Agromax/ adresinde açın. Statik dağıtım için geliştirme sunucusunu kapatın.

```sh
npm run build
npm run check
touch out/.nojekyll
```

GitHub Pages için yalnızca out içeriğini .nojekyll dahil gh-pages dalının köküne aktarın. Yerel üretim testi için out dizinini /Agromax/ altında sunun. Örneğin boş bir dizin kullanarak aşağıdaki komutları çalıştırabilirsiniz.

```sh
mkdir -p .next/preview
ln -sfn "$PWD/out" .next/preview/Agromax
python -m http.server 3400 --directory .next/preview
```

İkinci terminalde vitrin dizininden çalıştırın.

```sh
npx playwright install chromium
node scripts/test.mjs
node scripts/qa.mjs
```

İlk betik WebGL kapalı ve hareket azaltma açıkken çizimleri, açılır kartları, sekmeleri, yatay taşmayı ve formu kontrol eder. İkinci betik Chromium ve SwiftShader ile üç ekran boyutunda WebGL sahnelerini, onay zincirini, ticaret modlarını, raporu ve paket matrisini sınar. URL ve OUT ortam değişkenleri adresi ve görüntü dizinini değiştirir.

Fiziksel GPU akıcılığını ayrıca gerçek cihazda ölçün. Bulut makinesinin yazılımsal çizimiyle donanım performansı karşılaştırılamaz.

## İçerik sınırları

- Teknik sonuçlar ve fiyatlar proje metninden alınmıştır. Paket kotaları ve kesin haklar teklife bağlıdır.
- Form gönderim yapmaz. E-posta taslağında alıcı kullanıcı tarafından belirlenir.
- Drone, ticaret, Filiz AI, QR ve rapor verileri örnek amaçlıdır. Gerçek uçuş, ödeme, model çıkarımı veya imzalı belge üretimi yapılmaz.
- Arazi dokusu için Python, NumPy, SciPy, Pillow ile scripts/arazi.py çalıştırılabilir. PDF için ReportLab, Pillow ve DejaVu Sans ile scripts/rapor.py çalıştırın. Önizlemeler için pdftoppm -scale-to 850 -png public/analiz.pdf public/rapor/s kullanın.
