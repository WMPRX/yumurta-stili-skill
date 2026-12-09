#!/usr/bin/env python3
"""karsilastir.py: iki olc.py çıktısını yan yana koyar (Markdown tablo).

  python tools/karsilastir.py analiz/veri/olcu_referans.json analiz/veri/olcu_<ad>.json
"""
import sys, json

ROWS = [
    ('Süre (sn)', 'sure_sn'), ('Çekim sayısı', None), ('Çekim süresi ortancası (sn)', 'cekim_ortanca_sn'),
    ('Tekrar eden kare (%)', 'tekrar_kare_pct'), ('Kameranın durduğu kareler (%)', 'kamera.duran_pct'),
    ('Ölçek değişimi (% / kare, ortanca)', 'kamera.zoom_p50_pct_kare'), ('İtme / çekme (%)', ('kamera.itme_pct', 'kamera.cekme_pct')),
    ('Yana kayma p90 (px @640)', 'kamera.kayma_p90_px640'), ('Parlaklık p5 / p50 / p95', ('ton.y_p5', 'ton.y_p50', 'ton.y_p95')),
    ('Kontrast (p95 − p5)', 'ton.kontrast'), ('Koyu piksel < 0,08 (%)', 'ton.koyu_pct'), ('Doygunluk ortancası', 'renk.s_p50'),
    ('Sıcak / soğuk / mor (%)', ('renk.sicak_pct', 'renk.soguk_pct', 'renk.mor_pct')), ('En koyu %0,5 (RGB)', 'renk.en_koyu_rgb'),
    ('Mürekkep pikselleri (%)', 'cizgi_pct'), ('Vinyet (köşe / merkez)', 'vinyet'),
]
def get(d, k):
    for p in k.split('.'): d = d[p]
    return d
def cell(d, k):
    if k is None: return str(len(d['cekim_sn']))
    if isinstance(k, tuple): return ' / '.join(str(get(d, x)) for x in k)
    v = get(d, k); return ', '.join(map(str, v)) if isinstance(v, list) else str(v)
a, b = (json.load(open(p)) for p in sys.argv[1:3])
print(f"| Ölçü | {a['dosya']} | {b['dosya']} |\n|---|---|---|")
for name, k in ROWS: print(f"| {name} | {cell(a, k)} | {cell(b, k)} |")
