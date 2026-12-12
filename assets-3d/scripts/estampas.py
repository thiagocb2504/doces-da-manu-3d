"""Estampas da barraca para o Blender, geradas com PIL (python3 -I estampas.py).

- chita.png: chita vermelha com girassóis, flores e folhas, emendando sem costura (2048 px);
- faixa.png: a faixa laranja da barraca com a logo e "Doces que aquecem o coração";
- cardapio.png: o cardápio do cavalete, sem preços;
- petala.png: pétala de girassol com veios e transparência;
- folha-girassol.png: folha de girassol serrilhada com nervuras.
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.normpath(os.path.join(AQUI, "..", "texturas"))
FONTES = os.path.normpath(os.path.join(AQUI, "..", "fontes"))
LOGO = os.path.normpath(os.path.join(AQUI, "..", "..", "web", "public", "img", "logo-manu.png"))
os.makedirs(SAIDA, exist_ok=True)

DOCES = ["Brigadeiro", "Beijinho", "Brigadeiro de amendoim", "Morango do amor", "Maçã do amor", "Bolos no pote", "Caixas de doces"]


def elipse(d, cx, cy, rx, ry, ang, cor):
    pts = []
    for i in range(28):
        t = i / 28 * math.tau
        x, y = math.cos(t) * rx, math.sin(t) * ry
        pts.append((cx + x * math.cos(ang) - y * math.sin(ang), cy + x * math.sin(ang) + y * math.cos(ang)))
    d.polygon(pts, fill=cor)


def petalas(d, x, y, r, n, cor, giro, larg=0.36):
    for i in range(n):
        a = giro + i / n * math.tau
        elipse(d, x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55, r * 0.55, r * larg * 0.55, a, cor)


def girassol(d, x, y, r, giro, rnd):
    petalas(d, x, y, r * 1.06, 18, (150, 62, 12), giro + 0.09)
    petalas(d, x, y, r, 18, (255, 196, 30), giro, 0.32)
    petalas(d, x, y, r * 0.8, 18, (255, 214, 70), giro + 0.17, 0.28)
    d.ellipse([x - r * 0.44, y - r * 0.44, x + r * 0.44, y + r * 0.44], fill=(84, 38, 10))
    for i in range(60):
        a = i * 2.39996
        dd = math.sqrt(i / 60) * r * 0.38
        rr = r * 0.03
        d.ellipse([x + math.cos(a) * dd - rr, y + math.sin(a) * dd - rr, x + math.cos(a) * dd + rr, y + math.sin(a) * dd + rr], fill=(140, 70, 20))


def flor(d, x, y, r, cor, miolo, giro):
    petalas(d, x, y, r, 5, cor, giro, 0.75)
    d.ellipse([x - r * 0.28, y - r * 0.28, x + r * 0.28, y + r * 0.28], fill=miolo)


def folha(d, x, y, r, a):
    pts = []
    for i in range(21):
        t = i / 20
        pts.append((t * r, -math.sin(t * math.pi) * r * 0.32))
    for i in range(20, -1, -1):
        t = i / 20
        pts.append((t * r, math.sin(t * math.pi) * r * 0.32))
    rot = [(x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a)) for px, py in pts]
    d.polygon(rot, fill=(28, 120, 56))
    d.line([(x, y), (x + r * 0.95 * math.cos(a), y + r * 0.95 * math.sin(a))], fill=(70, 170, 90), width=max(2, int(r * 0.05)))


def chita(L=2048):
    S = 2
    W = L * S
    img = Image.new("RGB", (W, W), (204, 24, 32))
    d = ImageDraw.Draw(img)
    r = random.Random(7)
    for _ in range(5000):
        x, y = r.random() * W, r.random() * W
        d.ellipse([x, y, x + 5, y + 5], fill=(240, 190, 90))
    flores = [(r.random() * W, r.random() * W, (0.06 + r.random() * 0.04) * W, r.random() * 6) for _ in range(14)]
    folhas = [(r.random() * W, r.random() * W, (0.035 + r.random() * 0.025) * W, r.random() * 6) for _ in range(60)]
    peq = [(r.random() * W, r.random() * W, (0.014 + r.random() * 0.014) * W, r.random() * 6, r.random()) for _ in range(90)]
    for dx in (-W, 0, W):
        for dy in (-W, 0, W):
            for x, y, s, a in folhas:
                folha(d, x + dx, y + dy, s, a)
            for x, y, s, a, k in peq:
                cor, mio = ((253, 243, 225), (255, 194, 26)) if k < 0.45 else ((43, 73, 196), (253, 243, 225)) if k < 0.75 else ((244, 143, 177), (253, 243, 225))
                flor(d, x + dx, y + dy, s, cor, mio, a)
            for x, y, s, a in flores:
                girassol(d, x + dx, y + dy, s, a, r)
    img = img.resize((L, L), Image.LANCZOS)
    img.save(os.path.join(SAIDA, "chita.png"))


def fonte(nome, tam, peso=None):
    f = ImageFont.truetype(os.path.join(FONTES, nome), tam)
    if peso:
        try:
            f.set_variation_by_axes([96, peso, 100] if "Bricolage" in nome else [peso])
        except Exception:
            pass
    return f


def faixa():
    W, H = 4096, 800
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(242 - 20 * t), int(110 - 40 * t), int(40 - 12 * t)))
    d.rectangle([28, 28, W - 28, H - 28], outline=(255, 194, 26), width=22)
    logo = Image.open(LOGO).convert("RGBA").resize((640, 662), Image.LANCZOS)
    img.paste(logo, (110, 70), logo)
    f = fonte("Bricolage.ttf", 290, 800)
    d.text((860, 120), "Doces que aquecem", font=f, fill=(255, 243, 224))
    d.text((860, 420), "o coração", font=f, fill=(255, 194, 26))
    img.save(os.path.join(SAIDA, "faixa.png"))


def cardapio():
    W, H = 1024, 1440
    img = Image.new("RGB", (W, H), (255, 246, 230))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 330], fill=(204, 24, 32))
    logo = Image.open(LOGO).convert("RGBA").resize((260, 269), Image.LANCZOS)
    img.paste(logo, (40, 32), logo)
    f1 = fonte("Caveat.ttf", 140, 700)
    d.text((330, 50), "Doces", font=f1, fill=(255, 243, 224))
    d.text((330, 170), "da Manu", font=f1, fill=(255, 243, 224))
    f2 = fonte("Caveat.ttf", 84, 600)
    for i, nome in enumerate(DOCES):
        y = 420 + i * 118
        d.ellipse([60, y + 22, 96, y + 58], fill=(255, 194, 26))
        d.text((128, y - 8), nome, font=f2, fill=(58, 31, 20))
    f3 = fonte("Caveat.ttf", 64, 600)
    d.text((60, H - 130), "doces que aquecem o coração", font=f3, fill=(35, 67, 184))
    img.save(os.path.join(SAIDA, "cardapio.png"))


def petala():
    """Pétala de girassol: ponta fina, base estreita e alaranjada, veios finos no comprimento."""
    W, H, S = 256, 1024, 2
    w, h = W * S, H * S
    r = random.Random(3)
    forma = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(forma)
    lado = []
    for i in range(81):
        t = i / 80  # 0 = base (embaixo), 1 = ponta
        # base estreita, barriga um pouco acima do meio, ponta afinando arredondada
        larg = 0.22 + 0.78 * math.sin(math.pi * min(1.0, t * 0.92 + 0.04)) ** 0.7
        larg *= (1 - t ** 3) ** 0.5
        lado.append((w / 2 + larg * w * 0.47, h * 0.995 - t * h * 0.99))
    contorno = lado + [(w - x, y) for (x, y) in reversed(lado)]
    d.polygon(contorno, fill=255)
    forma = forma.filter(ImageFilter.GaussianBlur(1.5))
    cor = Image.new("RGB", (w, h))
    pc = cor.load()
    for y in range(h):
        t = 1 - y / h
        # base alaranjada, meio amarelo-ouro, ponta mais clara
        base = (238, 128, 8)
        meio = (255, 186, 18)
        ponta = (255, 214, 72)
        if t < 0.3:
            k = t / 0.3
            c = tuple(int(base[j] + (meio[j] - base[j]) * k) for j in range(3))
        else:
            k = (t - 0.3) / 0.7
            c = tuple(int(meio[j] + (ponta[j] - meio[j]) * k) for j in range(3))
        for x in range(w):
            pc[x, y] = c
    dv = ImageDraw.Draw(cor)
    for k in range(15):
        x0 = w / 2 + (k - 7) * w * 0.055
        pts = [(w / 2 + (x0 - w / 2) * (0.15 + 0.85 * math.sin(math.pi * min(1, t * 1.1)) ** 0.6) + math.sin(t * 9 + k) * 2, h * (1 - t)) for t in [i / 40 for i in range(41)]]
        dv.line(pts, fill=(236, 156, 14), width=S)
    cor = cor.filter(ImageFilter.GaussianBlur(1.0))
    ruido = Image.effect_noise((w, h), 18).convert("L").filter(ImageFilter.GaussianBlur(1.2))
    cor = Image.composite(cor, Image.blend(cor, Image.new("RGB", (w, h), (190, 110, 0)), 0.18), ruido.point(lambda v: 255 if v > 120 else 0))
    cor.putalpha(forma)
    cor.resize((W, H), Image.LANCZOS).save(os.path.join(SAIDA, "petala.png"))


def folha_girassol():
    """Folha de girassol: coração alongado, borda serrilhada, nervura central e laterais."""
    W = H = 1024
    S = 2
    w, h = W * S, H * S
    forma = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(forma)
    # contorno: lobos de coração na base, barriga larga, ponta comprida; borda serrilhada
    base_y, comp = h * 0.9, h * 0.84
    lado = []
    for i in range(121):
        t = i / 120
        if t < 0.12:
            larg = 0.05 + (t / 0.12) ** 0.6 * 0.88  # lobo saindo do cabinho
            y = base_y + math.sin(t / 0.12 * math.pi) * h * 0.05
        else:
            u = (t - 0.12) / 0.88
            larg = 0.93 * math.cos(u * math.pi / 2) ** 0.8
            y = base_y - u * comp
        serra = 1 + 0.03 * math.sin(i * 2.6)
        lado.append((w / 2 + larg * w * 0.47 * serra, y))
    pts = lado + [(w - x, y) for (x, y) in reversed(lado)]
    d.polygon(pts, fill=255)
    forma = forma.filter(ImageFilter.GaussianBlur(1.2))
    cor = Image.new("RGB", (w, h), (52, 108, 34))
    pc = cor.load()
    rnd = random.Random(8)
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            dx, dy = (x - w / 2) / w, (y - h / 2) / h
            k = 1 - min(1, math.hypot(dx, dy) * 1.6)
            g = (int(48 + 30 * k + rnd.random() * 8), int(100 + 40 * k + rnd.random() * 10), int(30 + 14 * k))
            pc[x, y] = g
            if x + 1 < w:
                pc[x + 1, y] = g
            if y + 1 < h:
                pc[x, y + 1] = g
                if x + 1 < w:
                    pc[x + 1, y + 1] = g
    dv = ImageDraw.Draw(cor)
    base = (w / 2, h * 0.9)
    topo = (w / 2, h * 0.08)
    dv.line([base, topo], fill=(150, 185, 90), width=9 * S)
    for k in range(7):
        t = 0.12 + k * 0.12
        y = base[1] + (topo[1] - base[1]) * t
        comp = (0.42 - 0.04 * k) * w * (1 - t * 0.5)
        for lado in (-1, 1):
            pts = []
            for i in range(21):
                u = i / 20
                pts.append((w / 2 + lado * comp * u, y - comp * 0.55 * u - comp * 0.15 * u * u))
            dv.line(pts, fill=(120, 165, 72), width=int((4 - k * 0.3) * S))
    cor = cor.filter(ImageFilter.GaussianBlur(0.8))
    cor.putalpha(forma)
    cor.resize((W, H), Image.LANCZOS).save(os.path.join(SAIDA, "folha-girassol.png"))


if __name__ == "__main__":
    chita()
    faixa()
    cardapio()
    petala()
    folha_girassol()
    print("ok")
