# AgroMax OS tanıtım sitesi

Bağımsız Next.js App Router uygulaması. Bu dizini (`vitrin`) çalışma ve dağıtım kökü olarak seçin. Depo kökündeki mevcut Vite uygulaması ayrı çalışır.

## Yerel üretim testi

Node.js 24 ve npm kullanın. Depo kökünden başlayın.

```sh
cd vitrin
npm ci
npm run build
npm run check
npm start -- -p 3200
```

Tarayıcıda http://localhost:3200 adresini açın. Geliştirme için `npm run dev` komutu varsayılan olarak 3000 portunu kullanır.

## Doğrulama

Üretim sunucusu açıkken ikinci terminalde aynı dizinden çalıştırın.

```sh
npx playwright install chromium
node scripts/test.mjs
node scripts/qa.mjs
```

İlk betik WebGL kapalı ve hareket azaltma açıkken sabit çizimi, seçicileri, Filiz AI yanıtını, üç sorun sahnesini, altı platform kartını, yatay taşmayı, sabit menü açıklığını, paket aktarımını ve e-posta taslağını kontrol eder. İkinci betik SwiftShader ile üç ekran boyutunda PNG görüntülerini screenshots dizinine yazar. URL ve OUT ortam değişkenleriyle adres ve çıktı dizini değiştirilebilir.

RX 6550M için donanım hızlandırmayı açın. Chrome'da chrome://gpu sayfasında WebGL 2 için etkin GPU'yu doğrulayın. Performans panelinde, üretim sürümünde 1440×900 ve 1280×720 çözünürlükte baştan sona kaydırma kaydı alın. Özellikle kürelerde, dalgada ve sabitlenen bölümlerin giriş çıkışında kare sürelerini inceleyin. 60 Hz için kare başına bütçe yaklaşık 16,7 ms. Bulut ortamındaki yazılımsal çizim fiziksel GPU performans testi yerine geçmez.

## İçerik ve veri sınırları

- Fiyatlar ve teknik sonuçlar sağlanan proje metninden alınmıştır. Model eğitimi ve saha doğrulaması bu tanıtım sitesinde çalıştırılmaz.
- Paketlerin kullanım alanları örnektir. Yayından önce ticari kapsam ve KDV bilgisini doğrulayın.
- Form ağ isteği yapmaz. Alıcı adresi tanımlı olmadığı için e-posta istemcisinde alıcıyı kullanıcı ekler.
- Filiz AI, rapor vitrini, QR, senaryolar ve parsel ölçümleri temsili verilerdir. QR metni bir örnek kayıttır. İmzalı belge üretilmez. 26 sayfalık raporun tanıtımı örnek özet içerir.
- Arazi dokusu önceden oluşturulmuştur. Yeniden üretmek için Python, NumPy, SciPy ve Pillow kurulu ortamda uygulama kökünden `python scripts/arazi.py` çalıştırılabilir. Yazı tipi, karekod ve doku yerel dosyalardır.
