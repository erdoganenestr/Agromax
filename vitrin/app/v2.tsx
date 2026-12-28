import { useState, useEffect, useRef } from "react";
import { Scene } from "./scenes";
import {
  Satellite,
  Box,
  Waves,
  GitBranch,
  ScanLine,
  Radar,
  Sun,
  Snowflake,
  Layers,
  Sprout,
  ChartSpline,
  Plane,
  Repeat,
  CloudOff,
  ShieldCheck,
  ArrowUpRight,
  FileText,
} from "lucide-react";
export function Report() {
  const ref = useRef<HTMLDialogElement>(null),
    [page, p] = useState(1);
  return (
    <>
      <button className="report" onClick={() => ref.current?.showModal()}>
        <FileText />
        Anlaşılır Analiz · 26 sayfalık PDF ＋
      </button>
      <dialog ref={ref} data-lenis-prevent aria-label="Rapor önizlemesi">
        <div className="controls">
          <strong>Örnek rapor</strong>
          <a href="/Agromax/analiz.pdf" download>
            PDF indir ↓
          </a>
          <button onClick={() => ref.current?.close()}>Kapat ×</button>
        </div>
        <img
          src={"/Agromax/rapor/s-" + String(page).padStart(2, "0") + ".png"}
          alt={"Parsel analizi sayfa " + page}
        />
        <div className="controls">
          <button disabled={page === 1} onClick={() => p(page - 1)}>
            ← Önceki
          </button>
          {page} / 26
          <button disabled={page === 26} onClick={() => p(page + 1)}>
            Sonraki →
          </button>
        </div>
      </dialog>
    </>
  );
}
function Choices({
  list,
  i,
  set,
}: {
  list: string[];
  i: number;
  set: (n: number) => void;
}) {
  return (
    <div className="choices">
      {list.map((v, j) => (
        <button key={v} aria-pressed={i === j} onClick={() => set(j)}>
          {v}
        </button>
      ))}
    </div>
  );
}
export function Flight() {
  const [k, set] = useState(0),
    [phase, next] = useState(0),
    [spot, mark] = useState(false);
  useEffect(() => {
    if (phase > 0 && phase < 4) {
      const timer = setTimeout(() => next(phase + 1), 580);
      return () => clearTimeout(timer);
    }
  }, [phase]);
  return (
    <section id="drone">
      <div className="wrap block split">
        <div>
          <div className="tag">
            <b />
            02　/　Otonom görevler · Simülasyon
          </div>
          <h2>
            Havadan keşif.
            <br />
            <span>Karar sizde.</span>
          </h2>
          <p>
            2A parselindeki sıcak noktayı işaretleyin. Ana röle kesilirse yedek
            hattı sınayıp uçuşu yeniden onaylayın.
          </p>
          <Choices
            list={["Ana rota", "Yedek rota"]}
            i={k}
            set={(j) => {
              set(j);
              next(0);
            }}
          />
          <div className="checks">
            {["Bağlantı", "Parsel sınırı", "Batarya", "Operatör onayı"].map(
              (v, i) => (
                <span key={v}>
                  {phase > i ? "✓" : "○"} {v}
                </span>
              ),
            )}
          </div>
          <button
            className="cta"
            disabled={phase > 0 && phase < 3}
            onClick={() => {
              if (!spot) {
                mark(true);
                next(1);
              } else if (!phase) next(1);
              else if (phase === 3) next(4);
              else {
                next(0);
                mark(false);
              }
            }}
          >
            {!spot
              ? "Sıcak noktayı işaretle"
              : phase === 0
                ? "Hattı denetle"
                : phase === 3
                  ? "Uçuşu onayla"
                  : phase === 4
                    ? "Görevi sıfırla"
                    : "Kontrol ediliyor…"}
          </button>
          {phase === 4 && (
            <p>2A reçetesine eklendi · Güney şeridinde kök nemini doğrula.</p>
          )}
        </div>
        <Scene k={k} marked={spot} active={phase === 4} />
      </div>
    </section>
  );
}
const modes = [
  "Açık Artırma",
  "Spot Pazar",
  "Ters İhale",
  "Vadeli Sözleşme",
  "Kooperatif Havuzlama",
];
export function Market() {
  const [visible, watch] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => watch(e.isIntersecting));
    o.observe(document.querySelector(".sale")!);
    return () => o.disconnect();
  }, []);
  const [i, set] = useState(0),
    [n, bid] = useState(2),
    [time, t] = useState(48),
    [step, advance] = useState(0);
  useEffect(() => {
    if (i || step || !time || !visible) return;
    const timer = setTimeout(() => {
      if ((time === 43 && n === 2) || (time === 35 && n === 3)) {
        bid(n + 1);
        t(time + 30);
      } else t(time - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [i, n, time, step, visible]);
  function reset(j: number) {
    set(j);
    advance(0);
    bid(2);
    t(48);
  }
  return (
    <section id="pazar" className="wrap block">
      <div className="tag">
        <b />
        03　/　Doğrulanmış B2B tarım pazarı · Örnek akış
      </div>
      <h2>
        Tarladan alıcıya <em>güven zinciri.</em>
      </h2>
      <Choices list={modes} i={i} set={reset} />
      <div className="split">
        <Scene trade k={step} />
        <div className="sale">
          <small>Simülasyon　/　{modes[i]}</small>
          <h3>
            {
              [
                "Buğday · Teklif defteri",
                "Anlık fiyatla alım",
                "Fabrika talebi · Ters ihale",
                "Hasatta teslim",
                "Ortak satış",
              ][i]
            }
          </h3>
          {i === 0 ? (
            <>
              <strong key={time}>{time} sn · Son dakika teklifi +30 sn</strong>
              {[n, n - 1, n - 2]
                .filter((x) => x >= 0)
                .map((x) => (
                  <div className="offer" key={x}>
                    Teklif {x + 1}{" "}
                    <span>
                      ₺
                      {(10 + x / 10).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      / kg
                    </span>
                  </div>
                ))}
              {!step && (
                <button
                  disabled={!time}
                  onClick={() => {
                    bid(n + 1);
                    if (time <= 60) t(time + 30);
                  }}
                >
                  Teklif ekle ＋
                </button>
              )}
              {!time && !step && (
                <button onClick={() => reset(0)}>Yeniden başlat</button>
              )}
            </>
          ) : (
            <p>
              {
                [
                  "",
                  "İlan fiyatını kontrol edin ve ödemeyi emanete alın.",
                  "Fabrika kalite koşullarını yayınlar. Uygun teklifler düşük fiyattan başlayarak sıralanır.",
                  "Teslim tarihi ve kalite sınıfını anlaşmaya bağlayın.",
                  "Üye partilerini kaliteye göre birleştirip tek ilanla satışa çıkarın.",
                ][i]
              }
            </p>
          )}
          <div className="checks">
            {["Emanet", "Kantar fişi", "QR pasaport"].map((x, j) => (
              <span key={x}>
                {step > j ? "✓" : "○"} {x}
              </span>
            ))}
          </div>
          {step === 3 ? (
            <a href="#mense">Kantar fişi 01 → QR menşe pasaportu</a>
          ) : (
            <button className="cta" onClick={() => advance(step + 1)}>
              {
                [
                  [
                    "İhaleyi kapat ve emanete al",
                    "Emanete al",
                    "Teklifi seç ve emanete al",
                    "Sözleşmeyi onayla ve emanete al",
                    "Havuzu sat ve emanete al",
                  ][i],
                  "Kantar fişi 01’i bağla",
                  "Pasaportu eşleştir ve ödemeyi çöz",
                ][step]
              }
            </button>
          )}
        </div>
      </div>
      <h3>
        AI Moderasyon v2 <small>Örnek akış</small>
      </h3>
      <div className="audit">
        {[
          "Korsan ilan|Üretici yetkisi eksik. Yayın beklemede.",
          "Hileli ilan|Kantar kaydı tutarsız. Belge incelemede.",
          "Yapay fiyat artırma|Bağlantılı teklifler işaretlendi. Operatör incelemesi gerekli.",
        ].map((x) => (
          <article key={x}>
            <ShieldCheck />
            <strong>{x.split("|")[0]}</strong>
            {x.split("|")[1]}
          </article>
        ))}
      </div>
    </section>
  );
}
const entries = [
  "Çok kaynaklı uydu|Sentinel-2 ve SAR|Bulutlu günlerde optik gözlemi Sentinel-1 radar kaydıyla karşılaştırın.",
  "Veri birleştirme küpü|Belirsizlik ± σ|Sensör, drone ve uydu ölçümlerini aynı zamana hizalayın.",
  "4D fizik ikizi|Yüzey suyu ve drenaj|Kök bölgesine ulaşmadan kaybolan suyu katmanlar boyunca izleyin.",
  "4D Savaş Odası|Kriz senaryoları|Sıcak dalgasında gece sulamasını ana sezondan ayrı deneyin.",
  "Öğrenen görüntü stüdyosu|DINOv2 + RF-DETR Small|Alan maskesini ve sıra boşluğu tahminini özgün görüntüde doğrulayın.",
  "Salgın ve zararlı radarı|Rüzgâr vektörü|Yayılım koridoruna bariyer şeridi yerleştirin.",
  "Güneş, su ve tarife|Maliyet şelalesi|Toprağı hidrolik batarya gibi kullanarak pompayı güneş saatlerine taşıyın.",
  "Mikroiklim ve don|Çukur riski ve sis|Soğuk havanın toplandığı alanlarda şafak öncesi ölçüm planlayın.",
  "Toprak sağlığı ikizi|0–120 cm · SOC · EC · NPK|Organik karbon ve iletkenliği besin analiziyle birlikte değerlendirin.",
  "Bitki büyümesi|GDD takibi|Derece gün toplamını sahadaki gelişim evresiyle eşleştirin.",
  "Makro gıda ve kuraklık|Havza rezervi|Rekoltenin P10, P50 ve P90 bantlarını rezerv eğilimiyle okuyun.",
  "Filo İşletim Sistemi|5 araç · Kapasite ve rota|Görevleri araç uygunluğu ve parsel uzaklığına göre dağıtın.",
  "Bölgesel kaynak takası|k-anonim paylaşım|Yeterli katılımcı oluşmadan bölgesel ihtiyaç özetini yayımlamayın.",
  "İnternetsiz saha|Kooperatif merkezi · SLA|Çevrimdışı paketi sahaya götürün. Bağlantı gelince görev sürelerini eşitleyin.",
  "MRV ve çelişki radarı|SHA-256 · Analiz geçmişi|Çelişen kayıtları kaynaklarıyla karşılaştırın ve kanıt dosyasını mühürleyin.",
];
export function Universe() {
  const [expanded, track] = useState<Record<number, boolean>>({});
  return (
    <section id="platform">
      <div className="wrap block">
        <div className="tag">
          <b />
          Platform　/　55+ çalışma alanı
        </div>
        <h2>
          Tek platform. <em>15 özellik.</em>
        </h2>
        {["Gözlem ve modelleme", "Risk ve üretim", "Operasyon ve güven"].map(
          (v, g) => (
            <div key={v}>
              <h3>{v}</h3>
              <div className="universe">
                {entries.slice(g * 5, g * 5 + 5).map((row, j) => {
                  const i = g * 5 + j,
                    I = [
                      Satellite,
                      Box,
                      Waves,
                      GitBranch,
                      ScanLine,
                      Radar,
                      Sun,
                      Snowflake,
                      Layers,
                      Sprout,
                      ChartSpline,
                      Plane,
                      Repeat,
                      CloudOff,
                      ShieldCheck,
                    ][i],
                    a = row.split("|");
                  return (
                    <details
                      key={i}
                      onToggle={(e) => {
                        const open = e.currentTarget.open;
                        track((prev) => ({ ...prev, [i]: open }));
                      }}
                    >
                      <summary aria-expanded={!!expanded[i]}>
                        <small>
                          {String(i + 1).padStart(2, "0")}　/　{a[1]}
                        </small>
                        <svg
                          viewBox="0 0 300 110"
                          className="art"
                          fill="none"
                          stroke="currentColor"
                        >
                          {Array.from({ length: 14 }, (_, k) => (
                            <path
                              key={k}
                              opacity={0.25 + k * 0.048}
                              d={
                                [
                                  "M0 " +
                                    k * 8 +
                                    " Q90 " +
                                    i * 13 +
                                    " 150 55 T300 " +
                                    (110 - k * 7),
                                  "M150 " + k * 4 + "l94 28 -94 28 -94 -28Z",
                                  "M0 " +
                                    (k * 6 + 26) +
                                    " Q75 " +
                                    (k * 7 - 60) +
                                    " 150 60 T300 " +
                                    (k * 6 + 10),
                                ][i % 3]
                              }
                              transform={
                                "rotate(" + ((i % 5) - 2) * 4 + " 150 55)"
                              }
                            />
                          ))}
                        </svg>
                        <I />
                        <strong>{a[0]}</strong>
                        <span aria-hidden="true">
                          {expanded[i] ? "−" : "＋"}
                        </span>
                      </summary>
                      <p>{a[2]}</p>
                    </details>
                  );
                })}
              </div>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
export function People() {
  const [i, set] = useState(0),
    profiles = [
      "Danışmanlar",
      "Kooperatifler",
      "Tarımsal İşletmeler",
      "Araştırma & Kurumlar",
    ];
  return (
    <section className="people" id="kim">
      <h2>Kimin için?</h2>
      <div className="split">
        <div>
          {profiles.map((v, j) => (
            <button
              className="question"
              key={j}
              aria-pressed={i === j}
              onClick={() => set(j)}
            >
              0{j + 1}　{v}
              <ArrowUpRight />
            </button>
          ))}
        </div>
        <article key={i}>
          <small>Örnek akış　/　{profiles[i]}</small>
          {[
            "Çoklu parsel ölçümlerini birleştir.|Çelişki Radarı ile Kanıt Zincirini incele.|Anlaşılır Analiz PDF raporunu paylaş.",
            "Kooperatif Merkezi’nde risk ve SLA sürelerini kontrol et.|Bölgesel Tarım Zekâsı ile arzı değerlendir.|Havuzlama ile toplu B2B satışa çık.",
            "Filo İşletim Sistemi ile otonom drone görevini planla.|Bulguyu değişken dozlu VRA reçetesine bağla.|Güneş–Su–Tarife planında tasarrufu karşılaştır.",
            "Terra Brain ile saha verilerini eşleştir.|Hibrit Kalibrasyon ile Makro Kuraklık Merkezi tahminini sına.|SHA-256 özetli MRV dosyasını hazırla.",
          ][i]
            .split("|")
            .map((x, j) => (
              <p key={x}>
                0{j + 1}　{x}
              </p>
            ))}
        </article>
      </div>
    </section>
  );
}
export function Matrix() {
  const [open, set] = useState(false);
  return (
    <details id="matris" onToggle={(e) => set(e.currentTarget.open)}>
      <summary aria-expanded={open}>
        Paketleri karşılaştır <span>{open ? "−" : "＋"}</span>
      </summary>
      <p>
        Örnek kullanım senaryoları. “—” sabit sınırı yayımlanmayan değerleri
        gösterir. Filiz AI kotası, parsel sayısı ve destek kapsamı teklifte
        netleşir.
      </p>
      <table>
        <thead>
          <tr>
            {[
              "Kapsam",
              "Temel",
              "İşletme",
              "Pro",
              "Kooperatif",
              "Kurumsal",
            ].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            "Filiz AI kotası|—|—|—|—|—",
            "Parsel sayısı|—|—|—|—|—",
            "Drone / filo|Keşif|Görev|Rota|Ortak filo|Çoklu saha",
            "B2B|Gözlem|Spot|İhale|Havuz|Sözleşme",
            "Kooperatif / API|Bireysel|İşletme|Ekip|Üye merkezi|API",
            "Destek|Başlangıç|Kurulum|Planlama|SLA|Entegrasyon",
          ].map((x) => (
            <tr key={x}>
              {x.split("|").map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
