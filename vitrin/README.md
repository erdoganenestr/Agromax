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

## Sinematik sahneler

`node scripts/cinema.mjs` ile 1440×900, 1280×720 ve 390×844 ekranlarda kamera, uçuş planı, ürün kartları, iki bölüm geçişi ve B2B emanet adımını kontrol edin. Görüntüleri OUT dizininde bulabilirsiniz. Hareket azaltma tercihi açıkken sabit sahneler ve SVG rotaları kullanılır.

Drone, hasat, parsel ve ticaret görselleri bu site için yapay zekâyla üretilmiş WebP dosyalarıdır. Görseller gerçek saha verisi değildir. Uçuş planı ve ticaret hareketleri Three.js ile simüle edilir.

## v2.3 · Etkileşimli stüdyo

`#bas` bölümünde nesne seçimi Three.js ışın kesişim testiyle yapılır. Parseli sürükleyerek döndürün. Sabit uyduya dokunarak örnek taramayı açıp kapatın. Uyduyu sürükleyerek yay hareketini deneyin. Drone yalnızca parselin iç bölgesine bırakıldığında kartsız tarama yapar. Tarama ve duvar kuşaklarının dışında bırakıldığında iniş diskine döner. Arka duvarın masayla birleştiği çizgiye yakın bıraktığınızda drone duvarda durur, mühür ise 75 derece eğimle duvara yaslanır. Masadaki mührü Shift ile sürükleyerek döndürebilir veya çift tıklayarak tam tur çevirebilirsiniz. Menşe bölümüne gitmek için mührün altındaki etikete tıklayın. Sıfırla düğmesi başlangıç konumlarını geri getirir.

`node scripts/studio.mjs` açılış ve hareket kanıtlarını kaydeder. `URL` canlı sayfanın adresini, `OUT` kayıt dizinini belirler. Yazılım tabanlı WebGL testi fiziksel GPU kare hızını ölçmez. Donanım testi için normal tarayıcıda donanım hızlandırmasını etkinleştirip gerçek cihazda kare sürelerini kaydedin.

`studio.webp` kullanıcı referansından türetilen hareketsiz sürümdür. `stone.webp` malzeme atlasıdır. Etkileşimli sürümün geometrisi ve fiziği app/models.ts, app/orbit.ts ve app/studio.tsx içinde tanımlanmıştır.

Stüdyo yansıması için kullanılan studio.hdr, Blender ile gelen Greg Zaal (Poly Haven, CC0) studio.exr dosyasından alınmıştır. Three.js r188 içinde RGBE biçimini HDRLoader okur. Drone gövdesi airframe.glb ve HDR dosyası vitrin klasöründen `blender -b -P scripts/assets.py` ile yeniden üretilebilir. Rotorlar, gimbal, parsel, mühür ve uydu etkileşim için bağımsız Three.js geometrileridir.
`node scripts/sweep.cjs` dört ekran boyutunda hareket adımlarını çizimden bağımsız sınar.
