from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from PIL import Image
pdfmetrics.registerFont(TTFont("Sans","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
c=canvas.Canvas('public/analiz.pdf',pagesize=(560,760))
c.setTitle('Anlaşılır Analiz • Parsel 01 • Örnek rapor')
data="""Anlaşılır Analiz|Parsel 01’de sulama kararı|Güney sınırında yeşil örtü seyrek. Kök nemi düşerken yüzey yer yer ıslak görünüyor.|Önce kök bölgesini kontrol edin. Su vermeden önce 06–12. sayfalardaki ölçümleri karşılaştırın.
Parsel sınırı|Kenar etkisi|Yol ve ağaç gölgeleri güneydeki ölçüme karışıyor.|Parselin iç kısmından ikinci bir örnek alın. İki konumu ayrı kaydedin.
Uydu gözlemi|Bulut kontrolü|Sentinel-2 görüntüsünün bir kısmında bulut gölgesi var.|Gölgeli alanı maskeleyin. Açık bir günde alınan görüntüyle tekrar karşılaştırın.
Radar|Yüzey nemi|Sentinel-1 geri saçılımı artmış. Pürüzlü toprak da bu sinyali değiştirebilir.|Toprak işleme günlüğünü kontrol edin. Radar kaydını sensörle eşleştirin.
Bitki örtüsü|NDVI • 0,78|Önceki 0,72 değerine göre artış var. Ortalama, güneydeki açıklığı gizliyor.|Seyrek alanda sıra boşluklarını inceleyin. Tek indeksle hastalık kararı vermeyin.
Bitkide su|NDMI|Yapraklardaki su sinyali zayıflıyor. Köklerde aynı hızda düşüş olmayabilir.|Gün ortası solmasını sabah gözlemiyle karşılaştırın.
Yüzey suyu|NDWI|Çukur kesimde açık suya benzeyen bir iz var.|Gölge olasılığını eleyin. Drenaj çıkışının fotoğrafını çekin.
Kök bölgesi|30 cm • %34 nem|Üst katman derin ölçüme göre daha kuru. Tek ölçüm sulama eşiği vermez.|Aynı saatte yeniden ölçün. Bitkinin kök derinliğini not edin.
Derin katman|60 cm • %39 nem|Derin katman yüzeye göre daha fazla su tutuyor.|Sulamadan sonra derine sızmayı izleyin. Alt sensörün değişimini kaydedin.
Toprak sağlığı|Kök zonu • pH 6,8|İletkenlik 1,1 dS/m. Sulama suyundaki tuzlar değeri etkileyebilir.|Su ve toprak örneklerini ayrı analiz ettirin. NPK kararını laboratuvarla doğrulayın.
Isı senaryosu|Sıcak hava dalgası|Senaryoda artan buharlaşma yüzeyde kalan suyu azaltıyor.|Öğle saatlerinde yaprak sıcaklığını izleyin. Solma kalıcıysa danışmana bildirin.
Gece senaryosu|12 mm sulama|Deneme dalında yüzey suyu azalırken drenaj artıyor. Bu miktar uygulama önerisi değildir.|Debiyi ve toprağın su alma hızını ölçmeden vanayı açmayın.
Enerji dengesi|Pompa • 42 kWh|Örnek yükün 28 kWh bölümünü güneş karşılıyor. Kalan 14 kWh şebekeden geliyor.|Güneş üretim saatleriyle pompa kaydını eşleştirin.
Tarife|Gece ve gündüz|Gece birim fiyatı düşük olsa da güneş katkısı ortadan kalkıyor.|Toplam maliyeti şebekeden çekilen enerjiyle hesaplayın.
Don takibi|Soğuk hava birikimi|Çukur kesimde sıcaklık daha hızlı düşüyor.|Şafak öncesinde bitki seviyesinde ölçüm yapın.
Büyüme|Derece gün toplamı|Gelişim evresi sıcaklık birikimiyle karşılaştırılıyor.|Ürüne özgü taban sıcaklığını seçin. Evreyi yaprak sayısıyla doğrulayın.
Görüntü analizi|Yabancı ot adayı|Güney şeridinde bitki sınıfları üst üste geliyor.|Maske sınırlarını özgün fotoğrafta inceleyin. Belirsiz bölgeleri işaretleyin.
Sıra kontrolü|Eksik çıkış|Görüntüdeki boşluk gölge veya eksik çıkış olabilir.|İlgili sırayı yürüyerek sayın ve gözlemi konumla kaydedin.
Zararlı riski|Rüzgâr yönü|Kuzeydoğu yönü olası yayılım hattında kalıyor.|Bariyer hattında örnekleme yapın. Bulgusuz alanda işlem başlatmayın.
Drone keşfi|Sıcak nokta 2A|Uydu izi için yakın görüntü gerekiyor.|Parsel sınırını, bağlantıyı ve bataryayı denetleyin. Operatör onayını bekleyin.
Saha bağlantısı|Yedek röle|Ana bağlantı kesildiğinde rota ikinci röleye yönleniyor.|Bağlantıyı yeniden sınayın. Yerel kayıtları eşitleyin.
Reçete|2A kontrol listesi|Görüntü ve kök ölçümü farklı konumları temsil edebilir.|Koordinatları eşleştirin. Uygulama dozunu uzman onayına bırakın.
Çelişki radarı|Yüzey ve derinlik|Yüzeyde su varken kök nemi düşüyor. Sıkışma olası nedenlerden biri.|Kesit açıp geçirgenliği kontrol edin. Sensör temasını test edin.
Menşe|Kantar ve parsel|Kantar kaydının parsel damgasıyla eşleşmesi gerekiyor.|Parti kimliğini ve tartım zamanını doğrulayın.
Su ve karbon|MRV kanıtı|Pompa kaydı var. Debi kaydı olmadan su tasarrufu hesaplanamaz.|Sayaç verisini ve enerji kaynağını ekleyin. Dosyanın SHA-256 özetini saklayın.
Saha planı|Sonraki kontrol|Öncelik güney sınırındaki kök bölgesi ve drenaj çıkışı.|Sabah nemi ölçün, 2A görüntüsünü ekleyin ve yeni ölçümlerle senaryoyu tekrar çalıştırın.""".splitlines()
for i,row in enumerate(data,1):
 title,sub,a,b=row.split('|')
 def text(x,y,v,s,color='#192F22'):
  c.setFont("Sans",s);c.setFillColor(color)
  for j,t in enumerate(simpleSplit(v,'Sans',s,470)):c.drawString(x,y-j*s*1.42,t)
 c.setFillColor('#F6F7F2');c.rect(0,0,560,760,fill=1,stroke=0)
 text(40,710,'agromax.    /    Filiz AI                                      ÖRNEK RAPOR',13)
 text(40,638,title,34);text(40,597,sub,19,'#067854')
 im=Image.open('public/arazi.webp').crop((0,120+i*5,1500,570+i*5))
 from io import BytesIO
 from reportlab.lib.utils import ImageReader
 buf=BytesIO();im.save(buf,format="JPEG",quality=76);buf.seek(0);c.drawImage(ImageReader(buf),40,411,480,144)
 text(40,365,'01    GÖZLEM',12,'#067854');text(40,335,a,16)
 text(40,215,'02    SAHADA KONTROL',12,'#067854');text(40,185,b,16)
 text(40,45,f'Parsel 01    /    Simülasyon                                            {i:02}   /   26',12)
 c.showPage()
c.save()
