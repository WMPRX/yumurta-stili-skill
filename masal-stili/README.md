# masal-stili

**Elle boyanmış bir 3B dünyada, yüzü çizili chibi karakterler. Claude ile, koddan, kare kare.**

Bu klasör, verilen bir referans animasyonun tarzını bir skill hâline getirir. Referans videoyu Gemini 4 Neon izledi; aynı video kare kare de ölçüldü. Çıkan kurallar ve sayılar motora işlendi. Hikâye ve karakterler her zaman sizin; referanstan yalnızca dil alınır.

- Dünya three.js ile tarayıcıda çiziliyor.
- Karakterler 3B; yüzleri Canvas 2D ile çiziliyor.
- Kareler Puppeteer ile tek tek yakalanıp ffmpeg ile birleştiriliyor.

Örnek: **Kazan** (`stories/kazan/`). Çırak Fındık gece gizlice iksir kaynatır, kazandan dev bir köpük canavarı çıkar, Usta Bilge onu bir şimşekle patlatır. Sözsüz, 17,5 sn, 1920×1080, 30 fps, referansla aynı ritimde 9 sert kesme.

## İçindekiler

| Yol | Ne |
|---|---|
| `SKILL.md` | Claude için skill: iş akışı, kurallar, tuzaklar |
| `STIL_KITABI.md` | Referanstan çıkarılan stil: kurgu, kamera, karakter, çizgi, gölgelendirme, ışık-renk, efekt; ölçüm tabloları ve örnek videonun karşılaştırması |
| `analiz/neon.md` | Gemini 4 Neon'un videoyu izleyip yazdığı tam rapor (çekim çekim zaman çizelgesi, paletler, imza özellikler, sık hatalar) |
| `analiz/veri/` | `tools/olc.py` ölçümleri: referans ve örnek video (JSON) |
| `engine/` | Motor: `render.mjs` (kare yakalama), `src/post.js` (mürekkep + lens bulanıklığı + efekt katmanı + bloom + renk), `src/chibi.js` (karakterler), `src/yuz.js` (2B yüz ifadeleri, göz kırpma), `src/boya.js` (boyalı dokular), `src/props.js` (mum, kazan, raf, kristal, pencere, ada, kule…), `src/fx.js` (ışık şeritleri, ✺ yıldızlar, şimşek, toz, parça patlaması, ışık konisi), `src/kamera.js` (çekim listesi, sert kesme, itme-çekme, Dutch açı, sarsıntı) |
| `stories/kazan/` | Örnek hikâye (`story.js`, oyuncular `CAST` içinde) |
| `stories/ifade-sayfasi/` | Bir hikâyenin bütün karakterlerini bütün ifadelerle tek sayfada gösterir |
| `tools/olc.py` | Bir videonun stil ölçüleri: kesmeler, kamera, ton, renk aileleri, çizgi, vinyet |
| `tools/karsilastir.py` | İki ölçümü yan yana Markdown tablo olarak verir |
| `tools/kelime_saat.py`, `zarf.py`, `bosluk_kes.py` | İsteğe bağlı seslendirme için (yumurta stilindekiyle aynı) |

## Kurulum

```bash
cd masal-stili/engine && npm install
```

Ayrıca ffmpeg, Google Chrome ya da Chromium (yolu `CHROME_PATH` ile verilebilir) ve numpy'li Python 3 gerekiyor.

- **Claude Code:** `masal-stili/` klasörünü `~/.claude/skills/masal-stili/` altına kopyalayın, sonra *"masal stiliyle … hakkında bir animasyon yap"* deyin.
- **Codex, Antigravity ve diğer ajanlar:** *"masal-stili/SKILL.md'yi oku, … yap"* deyin.

## Hızlı kullanım

```bash
cd masal-stili/engine
node render.mjs ifade-sayfasi --cast=kazan --stills=0            # karakterler × ifadeler
node render.mjs kazan --stills=0.7,2.2,3.9,5.9,7.2,8.0,10.4,14.8,16.5 --scale=.5
node render.mjs kazan --scale=.5                                  # taslak
python ../tools/olc.py ../stories/kazan/out/kazan_x0.5.mp4        # referansla karşılaştırılacak ölçüler
node render.mjs kazan                                             # 1920×1080 son hâl
```

GPU'suz bir makinede (SwiftShader) bir kare yarım çözünürlükte yaklaşık 1 sn, tam çözünürlükte yaklaşık 4 sn sürer. GPU'lu bir makinede bu süre çok daha kısadır.

## Referans videosu hakkında

Referans videonun kendisi repoda yok ve yayınlanmamalı. Yalnızca ondan çıkarılan sayılar ve tarif (Neon raporu) burada duruyor. Örnek hikâye, karakterler ve mekânlar bu skill için yeniden tasarlandı.
