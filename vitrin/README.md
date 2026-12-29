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

## v2.4 · Etkileşimli stüdyo

Uyduya tıklamak örnek analiz kartını ve spektral ışını açıp kapatır. Drone parselin ortasına bırakılınca kartsız optik tarama yapar. Duvarın birleşim çizgisine bırakılınca orada kalır. Diğer noktalardan diske döner. Mühür Shift ile sürüklenerek veya çift tıklanarak döndürülebilir. Arka duvara yaslandığında 75° açıyla durur. Etkileşim sırasında giriş metni gizlenir. Sıfırla ile sahne ilk konuma döner.

### Varlıklar

Blender 4.3.2, Cycles ve glTF Transform CLI 4.2.1 ile üretilmiştir. Çıktılar public dizininde hazırdır. Yalnızca varlıkları yenilemek için temiz bir /tmp/studio klasörü, Blender, Sharp ve PATH üzerinde gltf-transform gerekir. Betik varsa aynı isimli ara haritaları yeniden kullanır.

```sh
for part in table parsel muhur satellite airframe; do
  blender -b -t 2 -P scripts/bake.py -- "$part"
done
bash scripts/pack.sh parsel muhur satellite airframe
```

Her GLB'de ana yüzeyin albedo, teğet uzayı normal, pürüzlülük ve ortam kapanması (AO) haritaları bulunur. Küçük parçalar malzeme parametrelerini kullanır. Travertenin üç haritası 2048 × 2048 pikseldir. studio.hdr Greg Zaal'ın Blender içindeki CC0 studio.exr dosyasından üretilmiştir. Eski assets.py, v2.3 gövde dosyasını oluşturur. Yeni gövde için bake.py kullanılır. Google Draco çözücü lisansı public/draco içinde bulunur.

### Doğrulama

`node scripts/sweep.cjs` dört boyutta çizimden bağımsız hareket denemeleri yapar. `URL` ve `OUT` ile hedef ve çıktı yolu belirtilerek `node scripts/studio.mjs` ve `node scripts/test.mjs` çalıştırılır. Chromium SwiftShader sonuçları fiziksel GPU performansını göstermez. readyMs, gezinme başlangıcından ilk model çizim komutlarının gönderilmesine kadar geçen süreyi belirtir.
