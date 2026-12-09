# Masal stili: stil kitabı

Bu kitap tek bir referans animasyondan çıkarıldı. Referans 17,5 sn, 1280×720, 30 fps ve sessiz bir fantastik tanıtım montajı. İki kaynaktan geliyor:

1. **Neon raporu.** Video `agy-neon-medya` skill'i ile Gemini 4 Neon'a (XHigh) izletildi. Tam metin `analiz/neon.md` içinde.
2. **Ölçüm.** `tools/olc.py` videoyu kare kare ölçtü. Ham sayılar `analiz/veri/olcu_referans.json` içinde.

İki kaynağın örtüştüğü yerler kesin kabul edildi: 9 çekim, kesme saatleri, 30 fps akıcı hareket, tamamen sessiz ses. Rakamlar ölçümden, görsel betimlemeler Neon'dan ve karelere doğrudan bakılarak geldi.

Referansın hikâyesi, karakterleri ve mekânları kopyalanmaz. Kopyalanan şey yalnızca dil: oranlar, çizgi, ışık, renk, kurgu ve kamera.

---

## 1. Tek cümlede stil

Elle boyanmış dokulu, yer yer düşük poligonlu bir 3B dünyada, yüzleri 2B çizilmiş, siyah top elli, yaklaşık 4 kafa boyunda chibi karakterler. Her şeyi koyu mor-siyah bir mürekkep çizgisi sarar. Sıcak pratik ışıklar (mum, lamba, fener) soğuk mor-lacivert gecenin karşısında durur ve güçlü bloom yapar. Kurgu yaklaşık 2 saniyede bir sert kesmeyle akar; kamera hiçbir çekimde durmaz.

## 2. Kurgu ve kamera (ölçülen)

| Ölçü | Referans | Kural |
|---|---|---|
| Çekim sayısı / süre | 9 çekim / 17,53 sn | — |
| Çekim süreleri | 1,43 · 1,70 · 1,80 · 1,37 · 1,10 · 2,13 · 2,07 · 3,60 · 2,33 sn | ortanca 1,8 sn; en uzun çekim doruk anıdır |
| Geçiş | 8 kesmenin 8'i sert kesme | erime, kararma, grafik geçiş yok |
| Tekrar eden kare | %0 | 30 fps akıcı; 12 fps "ikişerli" yapma |
| Görüntü ölçeği değişimi | ortanca kare başına %0,28 | her çekim yavaş bir itme ya da çekme |
| İtme / çekme payı | %33 / %35 | ikisi yaklaşık eşit kullanılır |
| Yana kayma | %90'lık dilim 2 px/kare (640 genişlikte) | pan küçük; hareketin çoğu dolly |
| Dutch açı | 4–8° | büyü ve kaos anlarında; çekim boyunca 1–2° döner |
| Sarsıntı | yalnız darbelerde | şimşek ve patlama anında, 0,3–0,6 sn sönerek |

Kurgunun yapısı tanıtım montajıdır:

- **Kanca (0–5 sn):** üç çekimde bir komik ifade, bir büyü görseli ve bir merak noktası verilir.
- **Ölçek sıçraması (~5 sn):** dev bir tehdit gelir, karakterler arkadan görünür.
- **Mini yay (4 çekim):** heves → kontrol kaybı → sahte huzur → kaotik doruk.
- **Nefes açan kapanış:** sıcak ve geniş bir manzara planı.

Motor: `engine/src/kamera.js` (`Shots`). Her çekim bir `{ t, pos:[from,to], look:[from,to], fov:[from,to], roll:[from,to], ease, orbit }` girdisi; bir çekim, bir sonrakinin `t`'sinde sert kesmeyle biter. Varsayılan `ease` doğrusaldır (kamera çekim boyunca sabit hızla kayar; referansta durağan kare yalnızca ≈ %30); `ease: 'accel'` doruktaki hızlanan itmeyi verir, `kick(t, güç, süre)` darbe sarsıntısını.

## 3. Karakter

- **Oran:** şapkasız yaklaşık 4 kafa boyu (1:3,8 – 1:4,5). Şapka ya da kapüşonla birlikte kafa bloğu boyun %35–40'ını tutar.
- **Kafa:** hafif basık, yumuşak bir top. Biraz geniş, **burun yok**, göz çukuru yok. Ten soluk lavanta-beyaz (`#ecdff0`); hiçbir zaman kâğıt beyazı değil.
- **Yüz:** tamamen **2B çizim**, kafanın üstüne yansıtılır. İfade türleri:
  - Panik: beyaz yuvarlak göz, kalın siyah çerçeve, nokta göz bebeği, göz altında stres çizgileri, ter damlaları.
  - Sevimli: dolu koyu oval göz ve beyaz parıltı.
  - Heyecan: 4 köşeli beyaz yıldızlı göz.
  - Kapalı gözler: `- -`, `^ ^`, `> <`.
  - Öfke: parlayan düz renkli göz.
  - Ağız: tek çizgi (`~~~`, `⌒`) ya da koyu bordo iç, pembe dil, gerekirse beyaz diş şeridi.
- **İfade oyunculuğu:** 1 saniyelik bir çekimde bile 2–3 duygu geçer. Her geçişin önünde bir göz kırpma (4 kare) ya da tek karelik bir ezilme vardır: göz bir kare yassı açılır, sonra boyuna fırlar. Tepki pozları 6–8 kare tutulur. Ağız değişimleri 1–2 karelik keskin geçişlerdir.
- **Eller:** parmak yok. İnce koyu bileğin ucunda mat koyu bir top (`#1a1320`). **Bacaklar:** ince koyu çubuklar; isteğe bağlı iri, küt, yuvarlak burunlu çizmeler.
- **Kıyafet:** bol, katmanlı, okunaklı siluet: uzun cübbe, yamalı pelerin, kalın atkı, kemer ve iksir şişeleri. Kumaş elle boyanmış: bulutlu lekeler, çizili kıvrımlar, dikişler ve yamalar. Foto-gerçekçi dokuma yok.
- **Şapka:** iri. Cadı şapkasının kenarı omuz genişliğinin yaklaşık 2 katıdır ve ucu bükülür.
- **Saç:** birkaç kalın, yaprak biçimli tutam. Her tutamı mürekkep ayırır.
- **Dev yaratık:** kontrast için farklı bir dil kullanır: daha büyük, daha sert, daha çok çizgi ve dişli.

Motor: `engine/src/chibi.js` (`Chibi`), yüzler `engine/src/yuz.js` (`drawFace`, `blinkAt`, `flap`).

## 4. Çizgi

- **Her şey** çizgilidir: karakterler ve ön-orta plandaki bütün nesneler (raflar, tuğla derzleri, ampuller, kaya sırtları).
- **Kalınlık:** 720p'de karakterlerde 2–3,5 px, yani 1080p'de 3–5 px. Karakter çizgisi dünyanınkinden kalındır (motorda `userData.ink`: dünya 1, karakter 1,6, yaratık 1,9).
- **Renk:** saf siyah değil; çok koyu mor-siyah (`#120a16`; referansta `#070012` – `#1A020C`).
- **Fırça:** çizgi boyunca kalınlaşıp incelir, hafif kurudur. CAD çizgisi gibi düz değildir.
- **Uzak plan:** çizgiler sisle birlikte erir. Uzak şatoların ve adaların hattı yoktur.
- **İç çizgiler:** kıvrım, dikiş, yama ve tarama dokuya çizilir; dokudaki çizgi mürekkepten ince ve açıktır.

Motor: `post.js` mürekkep geçişi (derinlik sıçraması + normal kırığı, genişlik × gürültü). `look.inkPx` taban kalınlığı (1080'de px), `look.ink` gücü.

## 5. Gölgelendirme ve doku

- **Keskin 2 tonlu cel shading değil.** Yumuşak, resimsel bir ışık geçişi kullanılır (yaklaşık 2,5–3 yumuşak bant) ve gerçek, yumuşak kenarlı düşen gölgeler vardır.
- Gölge nötr gri değildir: mor-lacivert ya da koyu bordoya kayar.
- **Kenar ışığı (rim):** sahnedeki kaynağa göre değişir. Lamba yanında sıcak altın, kırmızı odada kırmızı, gün batımında sarı. Motorda `pose({ rim: { color, k } })`.
- **Seçici low-poly:** kayalar, ada altları, kristaller ve ağaç tepeleri düz yüzeylidir (`flatShading`). Mobilya, kule, mum ve kafa yumuşaktır.
- Dokular elle boyanmış görünür (`boya.js`): düz bir taban, açık ve koyu fırça lekeleri, ince çizili derzler. Normal map ya da PBR yok.

## 6. Işık ve renk (ölçülen + Neon paleti)

| Ölçü | Referans |
|---|---|
| Parlaklık (p5 / p50 / p95) | 0,05 / 0,18 / 0,63 |
| Kontrast (p95 − p5) | 0,58 |
| Koyu piksel (< 0,08) | %17 |
| Doygunluk ortancası | 0,60 (p90 0,84) |
| Renk aileleri | kırmızı-kahve %46 · sarı-turuncu %17 · mor-pembe %30 · mavi %6 · yeşil %1 |
| En koyu %0,5 | RGB (5, 0, 7): mor-siyah |
| En açık %0,5 | RGB (240, 223, 186): sıcak krem |
| Vinyet (köşe / merkez) | 0,49: köşeler merkezin yarısı kadar |

- **Pratik ışıklar** sahnede görünür: mum, fener, masa lambası, iksir şişesi, ip ampuller, kristal. Her birinin geniş ve yumuşak bir bloom'u vardır. Yalnızca ışık kaynakları parlar; HDR renk ile verilir (`hdr(hex, k)`, 1'in üstü).
- Sıcak kaynaklar soğuk ortamın karşısında durur. Geceleri pencereden lacivert gökyüzü (`#24357F`), içeride turuncu-kahve sıva ve ahşap (`#CF5F38`, `#A75025`, `#8B3C27`) görünür.
- Her çekimin bir rengi vardır: sıcak oda, pembe büyü spotu (`#BE64A1`), kan kırmızısı kaos (`#500F1B`, kırmızı flaş), altın gün batımı (`#E9AD77`). Ruh hali değişince oda rengi kesmeyle değişir.
- **Tam ekran renkli flaş:** büyü anında pembe-lavanta, doruğun başında kırmızı; 4–6 kare.
- **Volumetrik koni:** büyü spotu yarı saydamdır ve altındaki her şeyi boyar (`fx.beam`).
- **Sis:** dış mekânda uzak adaları sıcak puslu bir renge gömer. **Alan derinliği:** yakın planda arka plan yumuşaktır; ön plandan geçen nesne (omuz üstü) çok bulanıktır.

## 7. Efektler

Hepsi 3B dünyanın içine yerleştirilmiş grafik 2B öğelerdir (`fx.js`):

- **Işık şeritleri** (`Streaks`): kaynaktan dışa fırlayan parlak sarı-beyaz dikdörtgenler.
- **Şimşek** (`lightning`, 2B katman): zikzaklı, kalın-ince, parlak haleli; 5 karede söner.
- **Çizgi film yıldızları** (`Bursts`): ✺ biçiminde; beyaz dolgu, koyu kontur; zıplayarak açılıp söner.
- **Toz ve parıltı** (`twinkles`): havada yavaşça yüzen ışık zerreleri.
- **Parça patlaması** (`Debris`): yüzlerce düz yaprak ya da konfeti; kameraya doğru savrulur ve gölge düşürür.
- **Şok çizgileri** (`shockLines`): panik anında kafanın çevresinde.

## 8. Ses ve yazı

- Referansın ses izi tamamen sessizdir (-91 dB; Neon da "her örnek 0" diyor). Konuşma, müzik ve efekt yok.
- Ekranda altyazı, logo ya da başlık da yok; yazı yalnızca sahne içindeki tabelalardadır.
- Bu skill sesi ve altyazıyı **isteğe bağlı** tutar (`CAPTIONS`, `voice/words.json`, `tools/`). Seslendirilmiş bir Shorts yapılacaksa kök repodaki yumurta stilinin ses akışı aynen kullanılabilir.

## 9. En sık hatalar (Neon raporundan, motorda karşılığıyla)

| Hata | Karşılık |
|---|---|
| Sert 2 tonlu cel shading | Lambert + boyalı doku + yumuşak gölge; `MeshToonMaterial` kullanma |
| 3B burun, göz çukuru, parmaklı el | `Chibi`: burunsuz top kafa, 2B yüz, top el |
| Nötr gri gölge, beyaz ışık | Mor-lacivert `HemisphereLight` alt rengi; ışıklar sıcak ya da renkli |
| Uzak plana da kalın çizgi | Mürekkep uzakta incelir ve söner; dış mekânda `Fog` |
| 12 fps kırık animasyon | 30 fps; karikatür hissi yüzden, bekleme pozlarından ve flaşlardan gelir |
| Sabit kamera | Her çekimde bir itme ya da çekme; büyüde Dutch açı; darbede `kick` |
| Az ifade | Her çekimde 2–3 yüz; geçişlerde göz kırpma ya da ezilme |
| Gerçekçi PBR dünya | Düz yüzeyli kaya, boyalı doku |
| Bloom'suz ışık kaynağı | HDR renk (`hdr()`), `PointLight`, rim |
| Küçük şapka ve aksesuar | Kenar ≈ 2 × omuz; iri asa, fener ve şişeler |

## 10. Örnek video ile karşılaştırma

Aşağıdaki tablo, örnek hikâye **Kazan**'ın aynı araçla (`tools/olc.py`, yarım boy taslaktan) ölçülmüş sayılarını referansın yanına koyar. Kendi hikâyen için:

```
python tools/olc.py stories/<ad>/out/<ad>_x0.5.mp4 analiz/veri/olcu_<ad>.json
python tools/karsilastir.py analiz/veri/olcu_referans.json analiz/veri/olcu_<ad>.json
```

| Ölçü | referans | kazan_x0.5.mp4 |
|---|---|---|
| Süre (sn) | 17.53 | 17.53 |
| Çekim sayısı | 9 | 11 |
| Çekim süresi ortancası (sn) | 1.8 | 1.43 |
| Tekrar eden kare (%) | 0.0 | 0.0 |
| Kameranın durduğu kareler (%) | 29.8 | 41.6 |
| Ölçek değişimi (% / kare, ortanca) | 0.278 | 0.156 |
| İtme / çekme (%) | 33.1 / 34.6 | 20.2 / 37.5 |
| Yana kayma p90 (px @640) | 2.0 | 2.0 |
| Parlaklık p5 / p50 / p95 | 0.046 / 0.175 / 0.625 | 0.056 / 0.212 / 0.646 |
| Kontrast (p95 − p5) | 0.579 | 0.59 |
| Koyu piksel < 0,08 (%) | 17.1 | 11.1 |
| Doygunluk ortancası | 0.595 | 0.655 |
| Sıcak / soğuk / mor (%) | 63.4 / 5.6 / 30.4 | 67.4 / 5.2 / 24.4 |
| En koyu %0,5 (RGB) | 5, 0, 7 | 8, 0, 5 |
| Mürekkep pikselleri (%) | 2.11 | 0.7 |
| Vinyet (köşe / merkez) | 0.485 | 0.441 |

Okuma notları:
- **Çekim sayısı 11:** ölçü aracı 2,4 sn'deki pembe flaşı ve 7,17 sn'de büyük yakın plandaki yüz değişimini de kesme sayıyor; gerçek kesme sayısı 9 ve süreleri referansla aynı.
- **Kamera:** ölçüm tam piksellik kaymaya dayanır; uzak, geniş çekimlerde (2 ve 9) yavaş hareketi göremez. Referansın 9. çekimi de %68 durağan ölçülür.
- **Mürekkep payı:** yarım boy taslakta çizgiler 640 genişliğe küçülünce açılır ve eşiğin altında kalır; tam boyda pay artar. Daha kalın çizgi için `look.inkPx`.
- **Koyu piksel ve mor pay** hâlâ biraz düşük: kendi hikâyende gölgeli köşeleri daha karanlık bırak, mor dolgu ışığı kullan.
