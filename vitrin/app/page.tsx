"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Satellite,
  ScanLine,
  ChartNoAxesCombined,
  Leaf,
  Droplets,
  Zap,
  Check,
  Menu,
  X,
  Orbit,
  Focus,
  Route,
  FileText,
  Wind,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Expand,
  Shrink,
  Cloud,
  Monitor,
  ShieldCheck,
  MapPin,
  AudioLines,
} from "lucide-react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Globe from "./globe";
import { Chapter } from "./scenes";
import { Flight, Market, Universe, People, Report, Matrix } from "./v2";
const nav = [
    "Problem",
    "Tarım",
    "Drone",
    "Pazar",
    "Platform",
    "Teknoloji",
    "Sonuçlar",
    "Paketler",
  ],
  ids = [
    "problem",
    "yontem",
    "drone",
    "pazar",
    "platform",
    "teknoloji",
    "sonuclar",
    "paketler",
  ];
const num = (i: number) => "0" + (i + 1);
function Logo() {
  return (
    <a className="logo flex items-center" href="#bas">
      <svg width="35" height="35" viewBox="0 0 40 40" fill="currentColor">
        <path d="M17 5Q20 0 23 5L39 33Q40 36 36 36H4Q0 36 1 33Z" />
        <path
          d="M8 30H32M12 23H28M16 16H24"
          stroke="var(--logo,white)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      agromax<span>.</span>
    </a>
  );
}
function Nav() {
  const [open, set] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
    >
      <div
        className="bar"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) set(false);
        }}
      >
        <Logo />
        <nav className={open ? "opened" : ""}>
          {nav.map((v, i) => (
            <a key={v} href={"#" + ids[i]}>
              {v}
            </a>
          ))}
        </nav>
        <a href="#demo" className="cta">
          Demo Al <ArrowRight size={18} />
        </a>
        <button
          className="burger"
          aria-label="Menü"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Tabs({
  items,
  value,
  set,
}: {
  items: string[];
  value: number;
  set: (i: number) => void;
}) {
  return (
    <div className="tabs">
      {items.map((v, i) => (
        <button key={v} aria-pressed={value === i} onClick={() => set(i)}>
          {v}
        </button>
      ))}
    </div>
  );
}
const steps = [
  "Uydu Taraması",
  "Kök Nemi & Fizik",
  "DINOv2 + RF-DETR",
  "Reçete & Enerji Planı",
  "Keşif & MRV",
];
const notes = [
  "Sentinel-2 · Parsel görüntüsü",
  "Su dengesi · Kök bölgesi",
  "Bitki örtüsü · Sıra boşlukları",
  "Sulama saati · Pompa yükü",
  "Drone görevi · Saha onayı",
];
const stats = [
  [
    ["NDVI", "0,78"],
    ["Kök nemi", "%34"],
    ["Enerji", "42 kWh"],
  ],
  [
    ["NDVI", "0,78"],
    ["Önceki ölçüm", "0,72"],
    ["Değişim", "+0,06"],
  ],
  [
    ["Nem · 30 cm", "%34"],
    ["Nem · 60 cm", "%39"],
    ["pH", "6,8"],
  ],
  [
    ["Pompa", "42 kWh"],
    ["Güneş", "28 kWh"],
    ["Şebeke", "14 kWh"],
  ],
];
function Spark({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 100 30" className="spark">
      <polyline
        points={Array.from({ length: 27 }, (_, j) =>
          [
            j * 3.8,
            21 -
              (13 * j) / 27 +
              4 * Math.sin(8 * j + i) +
              4 * Math.sin(j * 0.65 + i * 3),
          ]
            .map((n) => n.toFixed(2))
            .join(","),
        ).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Hero() {
  const [panel, showPanel] = useState(0);
  const [mode, m] = useState(0),
    [step, s] = useState(0),
    [tab, t] = useState(0),
    [play, p] = useState(true),
    [big, b] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) p(false);
  }, []);
  useEffect(() => {
    if (play) {
      const id = setInterval(() => s((i) => (i + 1) % 5), 4800);
      return () => clearInterval(id);
    }
  }, [play]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") b(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <section className="hero wrap" id="bas">
      <div className="intro">
        <h1>
          Yüzeyin ötesini gör.
          <br />
          <span>Tarlayı yöneten işletim sistemi.</span>
        </h1>
        <p>
          AgroMax OS, uydu görüntülerini, toprak fiziğini ve yapay zekâyı tek
          bir saha kararına dönüştürür.
        </p>
      </div>
      <div className="mobileTabs">
        <Tabs
          items={["Küre", "Otonom akış", "Analitik"]}
          value={panel}
          set={showPanel}
        />
      </div>
      <div className="bento" data-panel={panel}>
        <div>
          <div className={"planet " + (big ? "big" : "")} data-mode={mode}>
            <div className="head">
              <Orbit />{" "}
              {
                ["Arazi küresi", "Fizik ikizi", "Karar ağı", "Tedarik ağı"][
                  mode
                ]
              }
              <button
                aria-label={big ? "Küçült" : "Büyüt"}
                onClick={() => b(!big)}
              >
                {big ? <Shrink /> : <Expand />}
              </button>
            </div>
            <div className="orbit" />
            <Globe mode={mode} />
            <Tabs
              items={["Gözlem", "4D İkiz", "Filiz AI", "B2B Pazar"]}
              value={mode}
              set={m}
            />
          </div>
        </div>
        <div className="flow panel">
          <div className="head">
            <AudioLines />
            Otonom akış<small>Örnek akış</small>
            <button
              aria-label={play ? "Duraklat" : "Oynat"}
              onClick={() => p(!play)}
            >
              {play ? <Pause /> : <Play />}
            </button>
          </div>
          {steps.map((v, i) => {
            const I = [Satellite, Droplets, ScanLine, Zap, Focus][i];
            return (
              <button
                key={v}
                className={"step " + (i === step ? "active" : "")}
                onClick={() => {
                  p(false);
                  s(i);
                }}
                aria-pressed={i === step}
              >
                <i>
                  <I />
                </i>
                <div>
                  <small>
                    {num(i)} <em>/ 05</em>
                  </small>
                  <strong>{v}</strong>
                  <sub hidden={i !== step}>{notes[i]}</sub>
                </div>
                {i === step ? (
                  <span className="pulse" />
                ) : i < step ? (
                  <Check size={16} />
                ) : (
                  <span className="pending" />
                )}
                {i === step && play && <u />}
              </button>
            );
          })}
        </div>
        <div className="analytics panel">
          <div className="head">
            <ChartNoAxesCombined />
            AgroMax OS Analitik
            <small>
              <b />
              Simülasyon
            </small>
          </div>
          <Tabs
            items={["Özet", "NDVI", "Toprak", "Enerji"]}
            value={tab}
            set={t}
          />
          <div className={"map map" + tab}>
            <svg viewBox="0 0 1500 850" preserveAspectRatio="none">
              <polygon
                points="174,30 1390,263 1282,788 77,554"
                fill="#5afd752f"
                stroke="#f7ffbe"
                strokeWidth="6"
                strokeLinejoin="round"
              />
            </svg>
            <span className="pulse" />
            <label>
              <MapPin size={13} /> Parsel 01
            </label>
          </div>
          {stats[tab].map(([k, v], i) => {
            const I = [Leaf, Droplets, Zap][i];
            return (
              <div className="metric" key={k}>
                <I size={17} />
                {k}
                <strong>{v}</strong>
                <Spark i={tab + i} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="below">
        <a href="#problem">
          <ArrowDown size={16} />
          Keşfetmek için kaydır
        </a>
        <span>AgroMax OS　/　Teknoloji raporu　2026</span>
      </div>
    </section>
  );
}
function Tag({ children }: { children: React.ReactNode }) {
  return (
    <div className="tag">
      <b />
      {children}
    </div>
  );
}
const problem = [
  [
    "Sorun veri eksikliği değil.",
    "Dağınık kararlar.",
    "Bitki stresi gözle fark edildiğinde 5–7 gün geçmiş olabilir. Uydu, drone ve sensör kayıtları farklı ekranlardayken hangi parsele önce gidilmeli?",
  ],
  [
    "Tek bir harita",
    "yetmiyor.",
    "Körlemesine ilaçlama girdiyi, yanlış saatte sulama pompa faturasını artırır. Ticarette doğrulanamayan menşe, sahte veya kayıtsız ürün riskini büyütür.",
  ],
  [
    "Ölçümden",
    "saha kararına.",
    "AgroMax, stresli bölgeyi kök nemiyle karşılaştırır. Sulama saatini enerjiye göre planlar, saha kontrolü ister ve ürünü parsel kaydına bağlar.",
  ],
];
function Pager({ n, i, id }: { n: number; i: number; id: string }) {
  function jump(j: number) {
    const e = document.getElementById(id)!;
    if (innerHeight <= 650) {
      window.dispatchEvent(new CustomEvent(id, { detail: j }));
      return;
    }
    window.scrollTo({
      top: e.offsetTop + ((e.offsetHeight - innerHeight) * (j + 0.5)) / n,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="pager">
      <button aria-label="Önceki" disabled={!i} onClick={() => jump(i - 1)}>
        <ChevronLeft />
      </button>
      {num(i)} / {num(n - 1)}
      <button
        aria-label="Sonraki"
        disabled={i === n - 1}
        onClick={() => jump(i + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
function Problem({ i }: { i: number }) {
  return (
    <section id="problem" className="track">
      <div className="pin wrap split">
        <div>
          <Tag>
            Problem　/　{["Sorun", "Kırılma", "Eyleme geçen sistem"][i]}
          </Tag>
          <div className="copy" key={i}>
            <h2>
              {problem[i][0]} <span>{problem[i][1]}</span>
            </h2>
            <p>{problem[i][2]}</p>
          </div>
          <Pager n={3} i={i} id="problem" />
        </div>
        <div className={"silver scene" + i}>
          <Globe mode={i} />
        </div>
      </div>
    </section>
  );
}
const indices = [
  [
    "(NIR − Kırmızı) / (NIR + Kırmızı)",
    "Yeşil örtünün canlılığını izler. Yoğun bitki örtüsünde farklar silinebilir. Tek başına hastalık tanısı koymaz.",
  ],
  [
    "(NIR − SWIR) / (NIR + SWIR)",
    "Bitki örtüsünün su içeriğine duyarlıdır. Kök nemini doğrudan ölçmez.",
  ],
  [
    "(Yeşil − NIR) / (Yeşil + NIR)",
    "Yüzeyde biriken açık suyu ayırır. Gölge ve yapılar suyla karışabilir.",
  ],
];
function Method() {
  const [i, set] = useState(0),
    [d, depth] = useState(1);
  return (
    <section id="yontem" className="wrap block">
      <Tag>01　/　Tarım zekâsı ve dijital ikiz</Tag>
      <div className="split">
        <div>
          <h2>
            Bir parsel.
            <br />
            <span>Birleşik ölçüm.</span>
          </h2>
          <p>
            Sentinel-2 optik görüntüsü, Sentinel-1 radar verisi (SAR), drone
            ortomozaikleri, yerel sensörler ve hava ölçümleri aynı konum ve
            zamana hizalanır.
          </p>
          <p>
            Veri birleştirme küpü, her tahminin yanına belirsizliğini (± σ)
            ekler.
          </p>
        </div>
        <div className="cube">
          {["Meteoroloji", "Uydu", "Drone", "Yerel sensör"].map((v, i) => (
            <div key={v} style={{ top: i * 49 + 72 }}>
              <i />
              {v}
            </div>
          ))}
        </div>
      </div>
      <div className="split lab">
        <div>
          <h3>Spektral göstergeler</h3>
          <Tabs items={["NDVI", "NDMI", "NDWI"]} set={set} value={i} />
          <strong>{indices[i][0]}</strong>
          <p>{indices[i][1]}</p>
          <small>NIR · Yakın kızılötesi　 SWIR · Kısa dalga kızılötesi</small>
        </div>
        <div>
          <h3>
            Toprak profili <small>Simülasyon</small>
          </h3>
          {["0–15 cm", "15–45 cm", "45–90 cm", "90–120 cm"].map((v, j) => (
            <button key={v} onClick={() => depth(j)} aria-pressed={d === j}>
              {v}
              <span>{["Yüzey", "Kök zonu", "Derin kökler", "Drenaj"][j]}</span>
            </button>
          ))}
          <p>
            Nem %{[22, 34, 39, 41][d]} · Organik karbon %
            {["2,4", "1,8", "1,1", "0,6"][d]} · EC{" "}
            {["1,2", "1,1", "1,3", "1,5"][d]} dS/m · pH{" "}
            {["6,6", "6,8", "7,1", "7,3"][d]}
          </p>
        </div>
      </div>
    </section>
  );
}
function Diagrams() {
  return (
    <section className="strip wrap">
      <Tag>Yöntem　/　Nasıl çalışır?</Tag>
      <h2>
        Tarlada <span>bir karar döngüsü.</span>
      </h2>
      <div className="five">
        {["Gözlemle", "Anla", "Simüle Et", "Öner", "Doğrula"].map((v, i) => (
          <article key={v}>
            <svg viewBox="0 0 180 140" fill="none" stroke="currentColor">
              {Array.from({ length: 7 }, (_, j) => (
                <g
                  key={j}
                  stroke={j === 4 ? "#10b981" : undefined}
                  strokeWidth={j === 4 ? 3 : 1}
                >
                  {
                    [
                      <ellipse
                        key="a"
                        cx="90"
                        cy="70"
                        rx={8 + 8 * j}
                        ry={4 + 6 * j}
                      />,
                      <path
                        key="b"
                        d={`M30 ${42 + j * 10}l60 -27 60 27 -60 27Z`}
                      />,
                      <path
                        key="c"
                        d={`M20 95 Q70 ${-60 + 27 * j} 100 68 T160 ${25 + j * 15}`}
                      />,
                      <path
                        key="d"
                        d={`M25 ${16 + j * 18} C80 ${16 + j * 18} 80 70 150 70l-12 -12m12 12 -12 12`}
                      />,
                      <ellipse
                        key="e"
                        cx="90"
                        cy="70"
                        rx="56"
                        ry="22"
                        transform={`rotate(${j * 26} 90 70)`}
                      />,
                    ][i]
                  }
                </g>
              ))}
            </svg>
            <strong>
              {num(i)}　{v}
            </strong>
            <p>
              {
                [
                  "Uydu ve sensör ölçümlerini eşleştir.",
                  "Stresin olası kaynağını ayır.",
                  "Sulama seçeneklerini ikizde dene.",
                  "Uygun saat ve dozu seç.",
                  "Sonucu sahada ölçüp kaydet.",
                ][i]
              }
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
const modules = [
  [
    "4D Fizik İkizi ve Savaş Odası",
    "Sulama saatini değiştirin. Yüzeyde kalan suyu ve drenajı ana sezonla karşılaştırın.",
    "Ana sezon",
    "Sıcak hava dalgası",
    "12 mm gece sulama",
    "Fark",
  ],
  [
    "Görüntü & Öğrenen ML Stüdyosu",
    "DINOv2 ile altı bölütleme görevi, RF-DETR Small (Apache-2.0) ile sayım ve sıra boşluğu tespiti. Perdeyi kaydırarak örnek maskeyi inceleyin.",
    "Önce",
    "Sonra",
  ],
  [
    "Salgın & Zararlı Radarı",
    "Rüzgârın taşıdığı riski izleyin. Yayılım hattındaki parseller için bariyer şeridi planlayın.",
    "Yayılım",
    "Bariyer planı",
  ],
  [
    "Güneş–Su–Tarife Optimizasyonu",
    "Toprağı su depolayan bir batarya gibi kullanın. Pompa yükünü güneş enerjisi santralinin (GES) üretim saatlerine taşıyın.",
    "Saatlik üretim",
    "Maliyet şelalesi",
  ],
];
function Exhibit({ i }: { i: number }) {
  const [j, set] = useState(0),
    [x, slide] = useState(54);
  const m = modules[i];
  return (
    <div className="exhibit split" key={i}>
      <div>
        <Tag>{num(i)} / 04　·　Simülasyon</Tag>
        <h3>{m[0]}</h3>
        <p>{m[1]}</p>
        {i === 1 && (
          <div className="tasks">
            {[
              "Yabancı ot",
              "Su basması",
              "Bitki örtüsü",
              "Toprak",
              "Gölge",
              "Stres alanı",
              "Sayım",
              "Sıra boşluğu",
            ].map((x) => (
              <small key={x}>{x}</small>
            ))}
            <small>Örnek görevler · Saha onayı bekleniyor</small>
          </div>
        )}
        {i !== 1 && (
          <Tabs
            items={m.slice(2)}
            value={j}
            set={(n) => {
              set(n);
            }}
          />
        )}
      </div>
      <div className="visual">
        {i === 0 && (
          <>
            <div className="soil" data-branch={j}>
              <svg viewBox="0 0 400 220" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="dirt" x2="0" y2="1">
                    <stop stopColor="#815534" />
                    <stop offset="1" stopColor="#241c17" />
                  </linearGradient>
                </defs>
                <path fill="url(#dirt)" d="M0 55Q75 35 200 60T400 52V220H0Z" />
                <path
                  d="M0 55Q75 35 200 60T400 52"
                  stroke="#79d579"
                  strokeWidth="6"
                  fill="none"
                />
                {Array.from({ length: 16 }, (_, n) => (
                  <g
                    key={n}
                    transform={`translate(${n * 25} ${55 - 9 * Math.sin(n * 0.4)})`}
                  >
                    <path
                      d="M0 0Q-12 -8 -9 -22Q1 -19 0 0Q0 -13 13 -16Q14 -4 0 0"
                      fill="#acfdb0"
                    />
                    <path
                      d="M0 0q16 31 0 64t5 44M6 33l-12 20m9 7 8 19"
                      stroke="#ffc99280"
                      fill="none"
                    />
                    <path
                      d={`M12 0v${[78, 45, 107, 94][j] + 26 * Math.sin(n)}m-4 -5 4 5 4 -5`}
                      stroke="#6edcff"
                      fill="none"
                      strokeDasharray="3 2"
                    />
                  </g>
                ))}
              </svg>
              <span>Yüzey suyu　{["12", "6", "8", "−4"][j]} mm</span>
              <span>↓　Drenaj　{["3", "1", "5", "+2"][j]} mm</span>
            </div>
            <small>
              {
                [
                  "Ana sezon · Referans",
                  "Dal A · Artan buharlaşma",
                  "Dal B · Sulama 23.00",
                  "Dal B − Ana sezon",
                ][j]
              }
            </small>
          </>
        )}
        {i === 1 && (
          <>
            <div className="curtain">
              <svg
                viewBox="0 0 400 200"
                preserveAspectRatio="none"
                style={{ clipPath: "inset(0 " + (100 - x) + "% 0 0)" }}
              >
                {Array.from({ length: 38 }, (_, n) => (
                  <ellipse
                    key={n}
                    cx={200 + 92 * Math.cos(n * 4) + 27 * Math.sin(n * 3)}
                    cy={100 + 35 * Math.sin(n * 4) + 20 * Math.cos(n * 2)}
                    rx={(n % 7) + 4}
                    ry={(n % 9) + 5}
                    fill={n % 3 ? "#56ff95ad" : "#ffbd30ba"}
                  />
                ))}
              </svg>
              <i style={{ left: x + "%" }} />
            </div>
            <input
              aria-label="Önce ve sonra"
              type="range"
              value={x}
              onChange={(e) => slide(+e.target.value)}
            />
            Önce　↔　Sonra
          </>
        )}
        {i === 2 && (
          <>
            <div className="radar">
              {[1, 2, 3, 4, 5].map((n) => (
                <ArrowUpRight key={n} />
              ))}
              {j === 1 && <i />}
            </div>
            <span className="flex gap-3">
              <Wind /> Kuzeydoğu · {j ? "Bariyer etkin" : "Yayılım koridoru"}
            </span>
          </>
        )}
        {i === 3 && (
          <>
            <div className="bars">
              {(j
                ? [92, 49, 20, 23]
                : [4, 9, 18, 44, 68, 86, 99, 96, 71, 43, 24, 6]
              ).map((v, k) => (
                <i
                  key={k}
                  style={{
                    height: v + "%",
                    marginBottom: j ? [0, 43, 23, 0][k] + "%" : "0",
                  }}
                >
                  {!j && <u style={{ height: k > 3 && k < 9 ? 94 : 6 }} />}
                </i>
              ))}
            </div>
            <small>
              {j
                ? "₺92 başlangıç　−49 GES　−20 tarife　= ₺23"
                : "06.00　 • GES üretimi　 | Pompa yükü　 18.00"}
            </small>
          </>
        )}
      </div>
    </div>
  );
}
const questions = [
  "Sulamayı 48 saat ertelersem ne olur?",
  "Gece tarifesi ne kazandırır?",
  "Don riski var mı?",
];
const answers = [
  [
    "Kök nemi düşüyor.",
    "Buharlaşma, yağıştan yüksek.",
    "İki gün içinde su stresi artabilir.",
    "Sabah kök nemini ölçüp sulamayı öne alın.",
  ],
  [
    "Gece birim fiyatı daha düşük.",
    "Gece güneş üretimi yok.",
    "Şebeke gideri tarife kazancını aşabilir.",
    "Önce öğlen GES fazlasını kullanın.",
  ],
  [
    "Gece sıcaklığı sıfıra yakın.",
    "Açık gökyüzü ısı kaybını artırıyor.",
    "Çukur parsellerde don olası.",
    "Şafaktan önce bitki seviyesinde sıcaklığı kontrol edin.",
  ],
];
function Filiz() {
  const [i, set] = useState(0);
  return (
    <section className="wrap block split" id="filiz">
      <div>
        <Tag>Karar desteği　/　Filiz AI</Tag>
        <h2>
          Bir soru.
          <br />
          <span>Dört aşamalı analiz.</span>
        </h2>
        <p>
          Filiz, tüm modülleri ve yerel model çıktılarını birlikte okuyarak
          kararın gerekçesini gösterir.
        </p>
        {questions.map((v, j) => (
          <button
            key={v}
            className="question"
            aria-pressed={i === j}
            onClick={() => set(j)}
          >
            {v}
            <ArrowUpRight size={17} />
          </button>
        ))}
      </div>
      <div className="analysis">
        <Tag>Örnek akış</Tag>
        <div className="chain" key={i}>
          {answers[i].map((v, j) => (
            <article key={v}>
              <small>
                {num(j)} / {["Gözlem", "Sebep", "Risk", "Aksiyon"][j]}
              </small>
              {v}
            </article>
          ))}
        </div>
        <Report />
      </div>
    </section>
  );
}
const results = [
  [
    "Yabancı ot",
    "DINOv2 Large · WS-DINO ile aynı 7 test kırpımı",
    ["IoU", "%37,95 → %60,78", "+%60,2"],
    ["Sınır F1 (2 px)", "%25,58 → %74,51", "~2,9×"],
    ["Hassasiyet", "%38,69 → %79,78", ""],
    ["Yanlış pozitif piksel", "4.099 → 495", "−%87,9"],
  ],
  [
    "Su basması",
    "DINOv2 Large · FloodNet · CDLA-Permissive-1.0 · Tesla T4",
    ["IoU", "%56,11"],
    ["Hassasiyet", "%75,69"],
    ["Yakalama", "%68,45"],
    ["Yanlış pozitif", "%3,38"],
  ],
  [
    "RF-DETR Small",
    "Apache-2.0 · AMD RX 6550M · DirectML",
    ["Ekran belleği", "309 MiB"],
    ["Açılış", "2,43 sn"],
    ["Medyan çıkarım", "138,9 ms"],
  ],
  [
    "Mühendislik",
    "Uygulama altyapısı ve dağıtım",
    ["Çalışma alanı", "55+"],
    ["Satır bazlı izolasyon", "PostgreSQL 17 + FORCE RLS"],
    ["İmzalı model dağıtımı", "Ed25519 + SHA-256"],
    ["3D sahne · RX 6550M", "~60 fps"],
  ],
];
function Results() {
  const [i, set] = useState(0);
  return (
    <section id="sonuclar" className="wrap block">
      <Tag>06　/　Doğrulanmış sonuçlar</Tag>
      <h2>
        Ölçüm ve <span>sınırları.</span>
      </h2>
      <Tabs items={results.map((r) => String(r[0]))} value={i} set={set} />
      <div className="score" key={i}>
        <h3>{results[i][1]}</h3>
        {(results[i].slice(2) as string[][]).map(([k, v, g]) => (
          <div key={k}>
            {k}
            <strong>{v}</strong>
            {g && <em>{g}</em>}
          </div>
        ))}
        <p>
          {
            [
              "Bu kıyas yalnızca aynı yedi görüntü kırpımını kapsar.",
              "Açık veriyle ön eğitim. Tarımsal saha onayı ayrıca yapılacak.",
              "Çok turlu GPU eğitimi sürüyor. Doğruluk skoru eğitim sonunda paylaşılacak.",
              "Akıcılık değeri belirtilen donanımdaki ürün sahnesine aittir.",
            ][i]
          }
        </p>
      </div>
    </section>
  );
}
function Passport() {
  return (
    <section id="mense" className="wrap block">
      <div className="split">
        <div>
          <Tag>07　/　İzlenebilirlik</Tag>
          <h2>
            Dijital menşe <span>pasaportu.</span>
          </h2>
          <p>
            Parselin uydu damgası ile kantar fişi aynı ürüne bağlanır. Su ve
            karbon kayıtları ölçüm, raporlama ve doğrulama (MRV) için birlikte
            taşınır.
          </p>
        </div>
        <div className="pass">
          <Logo />
          <img src="/Agromax/qr.svg" alt="Örnek parsel kaydı" />
          <h3>Parsel 01</h3>Uydu damgası · Kantar fişi 01
          <br />
          Su ve karbon MRV özeti
          <hr />
          <small>SHA-256 mühür　/　Simülasyon</small>
        </div>
      </div>
      <People />
    </section>
  );
}
const packs = ["Temel", "İşletme", "Pro", "Kooperatif", "Kurumsal"];
function Prices({ pick }: { pick: (n: number) => void }) {
  return (
    <section id="paketler" className="wrap block">
      <Tag>08　/　Paketler</Tag>
      <h2>
        Beş paket. <span>Açık fiyatlar.</span>
      </h2>
      <p>
        Tüm fiyatlar KDV hariçtir. Örnek kullanım alanları aşağıda, kesin modül
        kapsamı teklifte belirtilir.
      </p>
      <div className="five">
        {packs.map((v, i) => (
          <article key={v}>
            <small>
              {i}. {v}
              {i === 2 ? "　·　Önerilen" : ""}
            </small>
            <h3>₺{["0", "30.000", "65.000", "120.000", "200.000"][i]}</h3>
            {i ? "/ yıl" : "sabit"}
            <p>
              {[
                "Kullandığın Kadar Öde|Dönemsel gözlem|Parsel kontrolü|Tekil analiz",
                "Parsel takibi|Sulama planı|Drone keşfi|Spot pazar",
                "Fizik ikizi|Enerji planlama|VRA reçete|Savaş Odası",
                "Üye yönetimi|Ortak pazar|Filo paylaşımı|SLA takibi",
                "Özel dağıtım|Veri izolasyonu|API bağlantısı|MRV arşivi",
              ][i]
                .split("|")
                .map((v) => (
                  <span key={v}>
                    <Check size={16} />
                    {v}
                  </span>
                ))}
            </p>
            <a href="#demo" onClick={() => pick(i)}>
              Demo / Teklif Al <ArrowUpRight size={16} />
            </a>
          </article>
        ))}
      </div>
      <Matrix />
    </section>
  );
}
function Final({ pack, pick }: { pack: number; pick: (n: number) => void }) {
  const [draft, set] = useState(""),
    [legal, l] = useState(-1);
  useEffect(() => set(""), [pack]);
  return (
    <footer id="teknoloji">
      <svg className="topo" viewBox="0 0 1400 1400" preserveAspectRatio="none">
        {Array.from({ length: 74 }, (_, i) => (
          <path
            key={i}
            d={`M-50 ${i * 22} Q300 ${i * 14 - 310} 690 ${i * 21} T1500 ${i * 26 - 520}`}
          />
        ))}
      </svg>
      <div className="wrap relative">
        <Tag>Teknoloji　/　Mimari ve güvenlik</Tag>
        <h2>
          Bulutta eşleştir.
          <br />
          <span>Sahada çalıştır.</span>
        </h2>
        <div className="arch">
          <div>
            <Cloud />
            AgroMax Cloud<small>Merkezi Gemini ve uydu sunucusu</small>
          </div>
          <Route />
          <div>
            <ShieldCheck />
            İmzalı dağıtım<small>Ed25519 imzası · SHA-256 doğrulaması</small>
          </div>
          <Route />
          <div>
            <Monitor />
            Kendi kendini hazırlayan Windows EXE
            <small>Donanım algılama ve yerel kurulum</small>
          </div>
        </div>
        <div className="split end">
          <div>
            <Tag>Vizyon</Tag>
            <h2>
              Her kararın <span>izi kalsın.</span>
            </h2>
            <p>
              Hedefimiz, tarladaki her önerinin kaynağını üreticinin görebilmesi
              ve sonucunu kendi ölçümüyle sınayabilmesi.
            </p>
            {["Tanı", "Kur", "Sahada Doğrula"].map((v, i) => (
              <h3 key={v}>
                <small>{num(i)}</small>　{v}
              </h3>
            ))}
          </div>
          <Globe />
        </div>
        <div id="demo" className="split">
          <div>
            <Tag>İletişim</Tag>
            <h2>Demo talebi</h2>
            <p>
              Taslağınızı hazırlayın. E-posta uygulamanızda alıcı adresini
              ekleyip gönderin. Bu form veri göndermez.
            </p>
          </div>
          <form
            onChange={() => set("")}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              set(
                `Merhaba,\nAgroMax OS ${packs[pack]} paketi için demo ve teklif rica ediyorum.\n${f.get("note")}\n${f.get("name")} · ${f.get("mail")}`,
              );
            }}
          >
            <input
              required
              placeholder="Adınız ve soyadınız"
              aria-label="Adınız ve soyadınız"
              name="name"
            />
            <input
              required
              type="email"
              placeholder="E-posta adresiniz"
              aria-label="E-posta adresiniz"
              name="mail"
            />
            <select
              value={pack}
              onChange={(e) => pick(+e.target.value)}
              aria-label="Paket"
            >
              {packs.map((p, i) => (
                <option key={i} value={i}>
                  {p}
                </option>
              ))}
            </select>
            <textarea
              name="note"
              placeholder="İhtiyacınız (isteğe bağlı)"
              aria-label="İhtiyacınız"
            />
            <button className="cta">
              Taslak hazırla <ArrowRight />
            </button>
            {draft && (
              <div>
                <pre>{draft}</pre>
                <a
                  href={
                    "mailto:?subject=AgroMax%20OS%20Demo&body=" +
                    encodeURIComponent(draft)
                  }
                >
                  E-posta uygulamasında aç ↗
                </a>
              </div>
            )}
          </form>
        </div>
        <div className="bottom">
          <Logo />
          {["KVKK", "Lisanslar · Apache-2.0", "Görsel Kaynakları"].map(
            (v, i) => (
              <button key={v} onClick={() => l(i === legal ? -1 : i)}>
                {v}
              </button>
            ),
          )}
          © 2026 AgroMax
        </div>
        {legal >= 0 && (
          <p className="legal">
            {
              [
                "Form bilgileri tarayıcınızda işlenir. E-posta uygulamasına aktardığınız bilgileri göndermeden önce alıcıyı denetleyin.",
                "DINOv2 ve RF-DETR Small · Apache-2.0. FloodNet · CDLA-Permissive-1.0. Instrument Sans · SIL OFL. Simgeler · Lucide (ISC).",
                "Drone, buğday, parsel ve silo sahnelerinde yapay zekâyla üretilmiş temsili görseller kullanıldı. Rotalar, ağlar ve küreler kodla çizildi. Gerçek saha ölçümü içermez.",
              ][legal]
            }
          </p>
        )}
      </div>
    </footer>
  );
}
export default function Home() {
  const [a, A] = useState(0),
    [pack, pick] = useState(2);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduce
      ? null
      : new Lenis({ anchors: true, lerp: 0.115, autoRaf: true });
    lenis?.on("scroll", ScrollTrigger.update);
    const manual = (e: Event) => A((e as CustomEvent).detail);
    window.addEventListener("problem", manual);

    const context = gsap.context(() => {
      function pin(trigger: string, n: number, change: (i: number) => void) {
        const update = (s: ScrollTrigger) =>
          innerHeight > 650 &&
          change(Math.min(n - 1, Math.floor(n * s.progress)));
        const st = ScrollTrigger.create({
          trigger,
          start: "top top",
          end: "bottom bottom",
          onUpdate: update,
          onRefresh: update,
        });
        update(st);
      }
      pin("#problem", 3, A);

      if (!reduce) {
        gsap.utils.toArray<HTMLElement>(".chapter").forEach((el, index) => {
          const q = gsap.utils.selector(el);
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              end: "bottom top",
              scrub: 0.38,
            },
          });
          tl.fromTo(
            q(".frame"),
            { clipPath: "inset(11% 8% round 52px)" },
            { clipPath: "inset(0% 0% round 0px)", duration: 0.31 },
            0,
          )
            .fromTo(
              q("img"),
              { scale: index ? 1.04 : 1.32, yPercent: index ? -4 : 6 },
              {
                scale: index ? 1.28 : 1.02,
                yPercent: index ? 6 : -4,
                duration: 1,
              },
              0,
            )
            .fromTo(
              q(".caption"),
              { y: 75, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 0.18 },
              0.18,
            )
            .to(q(".caption"), { y: -56, autoAlpha: 0, duration: 0.12 }, 0.64)
            .fromTo(
              q(".reel"),
              { scaleX: 0 },
              { scaleX: 1, duration: 0.46 },
              0.27,
            )
            .to(q(".frame"), { yPercent: 12, duration: 0.24 }, 0.76);
        });
        gsap.fromTo(
          ".hero .planet .globe",
          { rotation: 0 },
          {
            rotation: 19,
            ease: "none",
            scrollTrigger: {
              trigger: ".hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.45,
            },
          },
        );
        gsap.fromTo(
          ".silver",
          { scale: 0.76, rotation: -16 },
          {
            scale: 1.09,
            rotation: 23,
            ease: "none",
            scrollTrigger: {
              trigger: "#problem",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.5,
            },
          },
        );
        gsap.utils.toArray<HTMLElement>(".universe").forEach((row) => {
          gsap.from(row.children, {
            y: 48,
            stagger: 0.09,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 92%",
              end: "top 35%",
              scrub: 0.35,
            },
          });
        });
        gsap.from(".end .globe", {
          scale: 0.64,
          rotation: -34,
          ease: "none",
          scrollTrigger: {
            trigger: ".end",
            start: "top bottom",
            end: "center center",
            scrub: 0.5,
          },
        });
        const media = gsap.matchMedia();
        media.add("(min-width: 980px) and (min-height: 740px)", () => {
          gsap.utils
            .toArray<HTMLElement>(".core .exhibit")
            .slice(0, -1)
            .forEach((card, i) => {
              gsap.to(card, {
                scale: 0.93,
                ease: "none",
                scrollTrigger: {
                  trigger: card.nextElementSibling,
                  start: "top 80%",
                  end: "top " + (118 + i * 12) + "px",
                  scrub: true,
                },
              });
            });
        });
        gsap.utils
          .toArray<HTMLElement>(".universe,.stage,.people article")
          .forEach((el) =>
            gsap.from(el, {
              y: 40,
              rotationX: 5,
              scale: 0.966,
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "top 50%",
                scrub: true,
              },
            }),
          );
        gsap.fromTo(
          ".pass",
          { rotationY: -23, rotationX: 12, rotationZ: -5 },
          {
            rotationY: 19,
            rotationX: -9,
            rotationZ: 4,
            ease: "none",
            scrollTrigger: {
              trigger: "#mense",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
        gsap.fromTo(
          ".cube div",
          { y: (i) => i * 32 - 50 },
          {
            y: 0,
            scrollTrigger: {
              trigger: ".cube",
              start: "top bottom",
              end: "center center",
              scrub: true,
            },
          },
        );
        gsap.from(".strip article", {
          y: 65,
          stagger: 0.2,
          scrollTrigger: {
            trigger: ".strip",
            start: "top 85%",
            end: "center 55%",
            scrub: true,
          },
        });
      }
    });
    return () => {
      window.removeEventListener("problem", manual);

      context.revert();
      lenis?.destroy();
    };
  }, []);
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Problem i={a} />
        <Method />
        <Diagrams />
        <div className="wrap core">
          {[0, 1, 2, 3].map((i) => (
            <Exhibit key={i} i={i} />
          ))}
        </div>
        <Filiz />
        <Chapter />
        <Flight />
        <Chapter harvest />
        <Market />
        <Universe />
        <Results />
        <Passport />
        <Prices
          pick={(i) => {
            pick(i);
          }}
        />
      </main>
      <Final pack={pack} pick={pick} />
    </>
  );
}
