#!/usr/bin/env python3
"""olc.py: bir videonun stil ölçüleri (kesme, kamera, ton, renk, çizgi). Referansla örneği aynı yöntemle ölçer.

  python tools/olc.py video.mp4 [cikti.json]

Kareler 640 px genişliğe indirilip okunur (oranı korunur). Parlaklık 0-1, renk HSV.
Alanlar (README'deki tabloya bak):
  kesmeler, cekim_sn          sert kesmeler (saniye) ve çekim süreleri
  kamera                      kare başına küresel kayma (px @640), zoom oranı, duran kare payı
  tekrar_kare_pct             bir önceki kareyle aynı kareler (ikişerli animasyon olsaydı ~%50)
  ton                         parlaklık dilimleri, kontrast (p95-p5), koyu/parlak payı
  renk                        doygunluk, sıcak/soğuk/mor payı, en koyu %0,5 ve en açık %0,5 renk
  aile                        altı renk ailesinin doygunlukla ağırlıklı payı
  cizgi_pct                   ince koyu çizgi piksel payı (mürekkep)
  vinyet                      köşe / merkez parlaklığı
"""
import sys, json, subprocess, numpy as np

def kareler(path, w=640):
    pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                         '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip().split(',')
    W, H = int(pr[0]), int(pr[1]); a, b = pr[2].split('/'); fps = float(a) / float(b)
    h = int(round(H * w / W / 2) * 2)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3), fps

def hsv(rgb):
    r, g, b = [rgb[..., i] for i in range(3)]
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx

def kayma(a, b):
    """iki gri kare arasındaki küresel öteleme (faz korelasyonu)"""
    A = np.fft.fft2(a - a.mean()); B = np.fft.fft2(b - b.mean())
    R = A * np.conj(B); R /= np.abs(R) + 1e-9
    r = np.fft.ifft2(R).real
    y, x = np.unravel_index(np.argmax(r), r.shape)
    if y > a.shape[0] // 2: y -= a.shape[0]
    if x > a.shape[1] // 2: x -= a.shape[1]
    return float(x), float(y), float(r.max())

def zoom(a, b):
    """merkezden ölçek değişimi: kenarlardaki kaymaların dağılma oranı"""
    h, w = a.shape; cs = []
    for (y0, x0) in [(0, 0), (0, w // 2), (h // 2, 0), (h // 2, w // 2)]:
        dx, dy, _ = kayma(a[y0:y0 + h // 2, x0:x0 + w // 2], b[y0:y0 + h // 2, x0:x0 + w // 2]); cs.append((dx, dy))
    cs = np.array(cs)  # sol-üst, sağ-üst, sol-alt, sağ-alt
    sx = ((cs[1, 0] + cs[3, 0]) - (cs[0, 0] + cs[2, 0])) / 2 / (w / 2)
    sy = ((cs[2, 1] + cs[3, 1]) - (cs[0, 1] + cs[1, 1])) / 2 / (h / 2)
    return -(sx + sy) / 2  # + = içeri itme (b'den a'ya)

def main():
    path = sys.argv[1]
    F, fps = kareler(path)
    n, h, w, _ = F.shape
    g = F.astype(np.float32).mean(-1) / 255
    gs = g[:, ::4, ::4]
    d = np.abs(np.diff(gs, axis=0)).mean(axis=(1, 2)) * 255
    med = np.median(d)
    kes = [i + 1 for i in range(len(d)) if d[i] > max(20, 4 * med) and (i == 0 or d[i] > 2.5 * d[i - 1])]
    sinir = [0] + kes + [n]
    cekim = [round((sinir[i + 1] - sinir[i]) / fps, 2) for i in range(len(sinir) - 1)]
    tekrar = float((d < 0.25).mean() * 100)
    # kamera: kesme olmayan komşu kareler
    hiz, zm, dur = [], [], 0
    G = g[:, ::2, ::2]
    for i in range(n - 1):
        if (i + 1) in kes: continue
        dx, dy, _ = kayma(G[i + 1], G[i]); z = zoom(G[i + 1], G[i])
        v = (dx * dx + dy * dy) ** .5 * 2
        hiz.append(v); zm.append(z)
        if v < .25 and abs(z) < .0008: dur += 1
    hiz = np.array(hiz); zm = np.array(zm)
    # renk ve ton (her 3. kare)
    S = F[::3].astype(np.float32) / 255
    Y = (S * [.2126, .7152, .0722]).sum(-1)
    H_, Sa, V = hsv(S)
    doygun = (Sa > .25) & (V > .15)
    W_ = Sa * doygun
    def pay(lo, hi):
        m = ((H_ >= lo) & (H_ < hi)) if lo < hi else ((H_ >= lo) | (H_ < hi))
        return float((W_ * m).sum() / (W_.sum() + 1e-9) * 100)
    aile = {'kirmizi': pay(345, 15), 'sari-turuncu': pay(15, 65), 'yesil': pay(65, 160), 'camgobegi': pay(160, 200),
            'mavi': pay(200, 255), 'mor-pembe': pay(255, 345)}
    yf = Y.reshape(-1); o = np.argsort(yf); k = max(1, len(yf) // 200)
    flat = S.reshape(-1, 3)
    # mürekkep: çevresinden belirgin koyu ince pikseller
    ink = []
    for y in Y:
        bl = (np.roll(y, 3, 0) + np.roll(y, -3, 0) + np.roll(y, 3, 1) + np.roll(y, -3, 1)) / 4
        ink.append(((y < .16) & (bl - y > .10)).mean())
    cy, cx = h // 2, w // 2
    kose = np.concatenate([Y[:, :h // 6, :w // 8].reshape(len(Y), -1), Y[:, -h // 6:, -w // 8:].reshape(len(Y), -1)], 1).mean()
    merkez = Y[:, cy - h // 6:cy + h // 6, cx - w // 6:cx + w // 6].mean()
    r = {
        'dosya': path.split('/')[-1], 'kare': n, 'fps': fps, 'sure_sn': round(n / fps, 2), 'boyut': [int(w), int(h)],
        'kesmeler': [round(k / fps, 2) for k in kes], 'cekim_sn': cekim, 'cekim_ortanca_sn': float(np.median(cekim)),
        'tekrar_kare_pct': round(tekrar, 1),
        'kamera': {'duran_pct': round(dur / max(1, len(hiz)) * 100, 1), 'kayma_p50_px640': round(float(np.median(hiz)), 2),
                   'kayma_p90_px640': round(float(np.percentile(hiz, 90)), 2),
                   'itme_pct': round(float((zm > .0008).mean() * 100), 1), 'cekme_pct': round(float((zm < -.0008).mean() * 100), 1),
                   'zoom_p50_pct_kare': round(float(np.median(np.abs(zm))) * 100, 3)},
        'ton': {f'y_p{p}': round(float(np.percentile(Y, p)), 3) for p in (1, 5, 25, 50, 75, 95, 99)},
        'renk': {'s_p50': round(float(np.median(Sa[V > .15])), 3), 's_p90': round(float(np.percentile(Sa[V > .15], 90)), 3),
                 'sicak_pct': round(pay(345, 70), 1), 'soguk_pct': round(pay(170, 255), 1), 'mor_pct': round(pay(255, 345), 1),
                 'en_koyu_rgb': [int(x) for x in (flat[o[:k]].mean(0) * 255)], 'en_acik_rgb': [int(x) for x in (flat[o[-k:]].mean(0) * 255)]},
        'aile': {a: round(v, 1) for a, v in aile.items()},
        'cizgi_pct': round(float(np.mean(ink)) * 100, 2),
        'vinyet': round(float(kose / merkez), 3),
    }
    r['ton']['kontrast'] = round(r['ton']['y_p95'] - r['ton']['y_p5'], 3)
    r['ton']['koyu_pct'] = round(float((Y < .08).mean() * 100), 1)
    r['ton']['parlak_pct'] = round(float((Y > .92).mean() * 100), 2)
    s = json.dumps(r, ensure_ascii=False, indent=1)
    print(s)
    if len(sys.argv) > 2: open(sys.argv[2], 'w').write(s)

if __name__ == '__main__':
    main()
