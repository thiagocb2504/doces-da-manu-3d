"""A barraca da Manu em 3D (Blender, metros, frente da barraca para -Y = +Z no site).

Rodar: blender.exe -b --factory-startup --python barraca_blender.py -- <pasta_saida> [--previa]

Monta: estrutura de metal, lona azul com babado ondulado e fundo com pregas, mesa com a toalha de chita
caída por simulação de tecido, estante de compensado, faixa, cardápio no cavalete e girassóis.
Bandeirinhas, luzinhas, chão e céu ficam no site (animados). Exporta barraca.glb.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
PREVIA = "--previa" in ARGS
ARGS = [a for a in ARGS if not a.startswith("--")]
SAIDA = ARGS[0] if ARGS else "."
AQUI = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.normpath(os.path.join(AQUI, "..", "texturas"))
PH = os.path.normpath(os.path.join(AQUI, "..", "polyhaven"))
HDRI = os.path.normpath(os.path.join(AQUI, "..", "..", "web", "public", "3d", "ceu", "spruit_sunrise_2k.hdr"))
os.makedirs(SAIDA, exist_ok=True)

LX = 1.55  # meia largura da tenda
YF = -1.15  # frente (site: z = +1.15)
YT = 1.25  # fundo
ALT = 2.3
MESA = dict(larg=2.7, prof=0.85, alt=0.78, y=-0.42)


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    c = bpy.context.scene
    c.render.engine = "CYCLES"
    c.cycles.device = "CPU"
    w = bpy.data.worlds.new("Mundo")
    c.world = w
    w.use_nodes = True
    nos = w.node_tree.nodes
    fundo = nos.get("Background") or nos.new("ShaderNodeBackground")
    env = nos.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(HDRI)
    w.node_tree.links.new(env.outputs["Color"], fundo.inputs["Color"])
    fundo.inputs["Strength"].default_value = 0.8
    out = nos.get("World Output") or nos.new("ShaderNodeOutputWorld")
    w.node_tree.links.new(fundo.outputs["Background"], out.inputs["Surface"])


def img(caminho, dados=False):
    i = bpy.data.images.load(caminho, check_existing=True)
    if dados:
        i.colorspace_settings.name = "Non-Color"
    return i


def material(nome, cor=(0.8, 0.8, 0.8), aspereza=0.6, metal=0.0, cor_img=None, normal_img=None, forca_normal=1.0,
             aspereza_img=None, alfa=False, brilho_tecido=0.0, verniz=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nos = m.node_tree.nodes
    ln = m.node_tree.links
    p = nos["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*cor, 1)
    p.inputs["Roughness"].default_value = aspereza
    p.inputs["Metallic"].default_value = metal
    p.inputs["Sheen Weight"].default_value = brilho_tecido
    p.inputs["Coat Weight"].default_value = verniz
    if cor_img:
        t = nos.new("ShaderNodeTexImage")
        t.image = img(cor_img)
        ln.new(t.outputs["Color"], p.inputs["Base Color"])
        if alfa:
            ln.new(t.outputs["Alpha"], p.inputs["Alpha"])
            for a, v in (("surface_render_method", "DITHERED"), ("blend_method", "CLIP")):
                try:
                    setattr(m, a, v)
                except (AttributeError, TypeError):
                    pass
    if aspereza_img:
        t = nos.new("ShaderNodeTexImage")
        t.image = img(aspereza_img, True)
        ln.new(t.outputs["Color"], p.inputs["Roughness"])
    if normal_img:
        t = nos.new("ShaderNodeTexImage")
        t.image = img(normal_img, True)
        nm = nos.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = forca_normal
        ln.new(t.outputs["Color"], nm.inputs["Color"])
        ln.new(nm.outputs["Normal"], p.inputs["Normal"])
    return m


def obj(nome, bm, mat=None, liso=True):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    if liso:
        for pol in me.polygons:
            pol.use_smooth = True
    o = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    if "Col" in me.color_attributes:
        me.color_attributes.active_color_name = "Col"
        me.color_attributes.render_color_index = me.color_attributes.active_color_index
    return o


def uv_caixa(bm, escala):
    """Projeção de caixa: cada face recebe UV pelo plano em que está (textura em tamanho real)."""
    uv = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
            l[uv].uv = (u / escala, v / escala)


def caixa(nome, centro, tam, mat, escala_uv=0.6, chanfro=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * tam[0], v.co.y * tam[1], v.co.z * tam[2])) + Vector(centro)
    if chanfro:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=chanfro, segments=2, affect="EDGES")
    bm.normal_update()
    uv_caixa(bm, escala_uv)
    return obj(nome, bm, mat, liso=False)


def tubo(nome, a, b, raio, mat, seg=12):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    eixo = b - a
    m = Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(eixo.normalized()).to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=raio, radius2=raio, depth=eixo.length, matrix=m)
    return obj(nome, bm, mat)


def grade(nome, nu, nv, f, mat, uv_f=None):
    """Malha (nu x nv) com posição f(u, v) e UV uv_f(u, v), u e v em 0..1."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(f(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu):
            face = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            for l, (a, b) in zip(face.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uv].uv = uv_f(a / nu, b / nv) if uv_f else (a / nu, b / nv)
    return obj(nome, bm, mat)


# ———————————————————————————————————— peças


def estrutura():
    metal = material("metal", (0.78, 0.8, 0.84), aspereza=0.32, metal=0.9)
    cantos = [(-LX, YF), (LX, YF), (-LX, YT), (LX, YT)]
    for i, (x, y) in enumerate(cantos):
        tubo(f"poste{i}", (x, y, 0), (x, y, ALT), 0.021, metal)
        tubo(f"pe{i}", (x, y, 0), (x, y, 0.012), 0.04, metal)
    for (a, b) in ((0, 1), (2, 3), (0, 2), (1, 3)):
        (xa, ya), (xb, yb) = cantos[a], cantos[b]
        tubo(f"barra{a}{b}", (xa, ya, ALT), (xb, yb, ALT), 0.017, metal)
    pico = (0, (YF + YT) / 2, ALT + 0.62)
    for i, (x, y) in enumerate(cantos):
        tubo(f"caibro{i}", (x, y, ALT), pico, 0.014, metal)


def lona():
    tecido = material("lona", (0.1, 0.2, 0.68), aspereza=0.78,
                      normal_img=os.path.join(PH, "fabric_pattern_07", "fabric_pattern_07_nor_gl_2k.jpg"), forca_normal=0.5)
    r = random.Random(2)
    fase = [r.random() * 6 for _ in range(4)]
    yc = (YF + YT) / 2
    py = (YT - YF) / 2

    def teto(u, v):
        x, y = (u * 2 - 1), (v * 2 - 1)
        k = max(abs(x), abs(y))
        z = ALT + 0.62 * (1 - k)
        z += 0.025 + 0.02 * math.sin(math.pi * (1 - k)) * -1  # cede entre os caibros
        z += 0.006 * math.sin(x * 23 + fase[0]) * math.sin(y * 17 + fase[1]) * (1 - k)
        return (x * (LX + 0.02), yc + y * (py + 0.02), z)

    grade("teto", 90, 90, teto, tecido, lambda u, v: (u * 4, v * 4))

    # babado: faixa com a borda de baixo em ondas (semicírculos), nos quatro lados
    def babado(nome, a, b):
        a, b = Vector(a), Vector(b)
        comp = (b - a).length
        n_ondas = max(6, round(comp / 0.13))

        def f(u, v):
            p = a.lerp(b, u)
            t = (u * n_ondas) % 1
            onda = math.sqrt(max(0.0, 1 - (t * 2 - 1) ** 2)) * 0.065
            z = ALT + 0.03 - v * (0.19 + onda)
            pre = 0.006 * math.sin(u * comp * 40)
            dirn = Vector((-(b - a).y, (b - a).x, 0)).normalized()
            q = p + dirn * pre
            return (q.x, q.y, z)

        o = grade(nome, int(n_ondas * 16), 6, f, tecido, lambda u, v: (u * comp * 3, v * 0.7))
        o.modifiers.new("esp", "SOLIDIFY").thickness = 0.003

    babado("babado-frente", (-LX - 0.02, YF - 0.02, 0), (LX + 0.02, YF - 0.02, 0))
    babado("babado-esq", (-LX - 0.02, YT + 0.02, 0), (-LX - 0.02, YF - 0.02, 0))
    babado("babado-dir", (LX + 0.02, YF - 0.02, 0), (LX + 0.02, YT + 0.02, 0))
    babado("babado-fundo", (LX + 0.02, YT + 0.02, 0), (-LX - 0.02, YT + 0.02, 0))

    # parede do fundo com pregas
    def parede(u, v):
        x = (u * 2 - 1) * LX
        pregas = 0.035 * math.sin(u * 46) * (0.4 + 0.6 * (1 - v))
        return (x, YT - 0.01 + pregas, (1 - v) * ALT)

    grade("parede", 160, 20, parede, material("lona-fundo", (0.06, 0.12, 0.42), aspereza=0.85,
                                              normal_img=os.path.join(PH, "fabric_pattern_07", "fabric_pattern_07_nor_gl_2k.jpg"), forca_normal=0.5),
          lambda u, v: (u * 6, v * 4))


def mesa_e_toalha():
    madeira = material("mesa", (0.5, 0.35, 0.2), aspereza=0.7)
    mesa = caixa("mesa", (0, MESA["y"], MESA["alt"] / 2), (MESA["larg"], MESA["prof"], MESA["alt"]), madeira)
    mesa.modifiers.new("col", "COLLISION")
    mesa.collision.thickness_outer = 0.006
    mesa.collision.cloth_friction = 10
    chao = caixa("chao-tmp", (0, 0, -0.05), (8, 8, 0.1), None)
    chao.modifiers.new("col", "COLLISION")
    chao.collision.thickness_outer = 0.004

    sobra = 0.62
    L, P = MESA["larg"] + sobra * 2, MESA["prof"] + sobra * 2
    toalha = grade("toalha", 150, 70, lambda u, v: ((u - 0.5) * L, MESA["y"] + (v - 0.5) * P, MESA["alt"] + 0.03),
                   material("chita", aspereza=0.88, cor_img=os.path.join(TEX, "chita.png"),
                            normal_img=os.path.join(PH, "fabric_pattern_07", "fabric_pattern_07_nor_gl_2k.jpg"), forca_normal=0.35),
                   lambda u, v: (u * L / 0.9, v * P / 0.9))
    pano = toalha.modifiers.new("pano", "CLOTH")
    s = pano.settings
    s.quality = 7
    s.mass = 0.25
    s.tension_stiffness = 20
    s.compression_stiffness = 20
    s.shear_stiffness = 8
    s.bending_stiffness = 0.6
    s.air_damping = 1.5
    pano.collision_settings.distance_min = 0.004
    pano.collision_settings.use_self_collision = False
    cena = bpy.context.scene
    cena.frame_start, cena.frame_end = 1, 70
    for f in range(1, 71):
        cena.frame_set(f)
    bpy.ops.object.select_all(action="DESELECT")
    toalha.select_set(True)
    bpy.context.view_layer.objects.active = toalha
    bpy.ops.object.modifier_apply(modifier="pano")
    toalha.modifiers.new("esp", "SOLIDIFY").thickness = 0.002
    bpy.data.objects.remove(chao)
    bpy.data.objects.remove(mesa)  # a toalha cobre tudo; a mesa não aparece


def estante():
    comp = material("compensado", cor_img=os.path.join(PH, "plywood", "plywood_diff_2k.jpg"),
                    aspereza_img=os.path.join(PH, "plywood", "plywood_rough_2k.jpg"),
                    normal_img=os.path.join(PH, "plywood", "plywood_nor_gl_2k.jpg"))
    y, larg = 0.85, 2.3
    for i, z in enumerate((0.35, 0.8, 1.25, 1.7)):
        caixa(f"prateleira{i}", (0, y, z), (larg, 0.32, 0.022), comp, chanfro=0.002)
    for lado in (-1, 1):
        caixa(f"lateral{lado}", (lado * larg / 2, y, 0.95), (0.036, 0.34, 1.9), comp, chanfro=0.002)


def faixa():
    m = material("faixa", aspereza=0.65, cor_img=os.path.join(TEX, "faixa.png"))
    larg, alt = 2.9, 2.9 / 5.12
    r = random.Random(5)

    def f(u, v):
        x = (u - 0.5) * larg
        ond = 0.012 * math.sin(u * 9 + 1) * (0.5 + v) + 0.004 * math.sin(u * 31)
        return (x, YF - 0.03 + ond, 1.55 + v * alt)

    grade("faixa", 120, 10, f, m)


def cardapio():
    madeira = material("cavalete", cor_img=os.path.join(PH, "plywood", "plywood_diff_2k.jpg"),
                       normal_img=os.path.join(PH, "plywood", "plywood_nor_gl_2k.jpg"), aspereza=0.6)
    pai = bpy.data.objects.new("cavalete", None)
    bpy.context.scene.collection.objects.link(pai)
    pecas = []
    placa = grade("cardapio", 1, 1, lambda u, v: ((u - 0.5) * 0.58, -0.016, 0.6 + v * 0.815),
                  material("cardapio", aspereza=0.75, cor_img=os.path.join(TEX, "cardapio.png")))
    pecas.append(placa)
    pecas.append(caixa("quadro", (0, 0, 1.0), (0.64, 0.025, 0.88), madeira, 0.4, 0.004))
    for x in (-0.24, 0.24):
        pecas.append(caixa(f"perna{x}", (x, 0.05, 0.6), (0.035, 0.035, 1.25), madeira, 0.4, 0.003))
    traseira = caixa("perna-tras", (0, 0.25, 0.6), (0.035, 0.035, 1.25), madeira, 0.4, 0.003)
    traseira.rotation_euler = (-0.32, 0, 0)
    pecas.append(traseira)
    for p in pecas:
        p.parent = pai
    pai.location = (2.05, -1.55, 0)
    pai.rotation_euler = (0.13, 0, math.radians(-22))


def _cor(bm):
    return bm.verts.layers.float_color.get("Col") or bm.verts.layers.float_color.new("Col")


def _pinta(vs, cam, cor):
    for v in vs:
        v[cam] = (*cor, 1.0)


def girassol_base(semente):
    """Girassol detalhado (de frente para +Z): miolo em cúpula com flósculos em espiral, duas voltas de
    pétalas curvas e torcidas, brácteas verdes atrás. Devolve [miolo, petalas] (malhas compartilhadas)."""
    r = random.Random(semente)
    R = 0.055
    # ——— miolo, flósculos, receptáculo e brácteas (tudo com cor de vértice)
    bm = bmesh.new()
    cam = _cor(bm)
    aneis, seg = 20, 72
    altura = lambda d: 0.011 * (1 - (d / R) ** 2)  # cúpula
    grade_v = [[bm.verts.new((math.cos(i / seg * math.tau) * R * j / aneis, math.sin(i / seg * math.tau) * R * j / aneis, altura(R * j / aneis))) for i in range(seg)] for j in range(1, aneis + 1)]
    centro = bm.verts.new((0, 0, altura(0)))
    for i in range(seg):
        bm.faces.new((centro, grade_v[0][i], grade_v[0][(i + 1) % seg]))
    for j in range(aneis - 1):
        for i in range(seg):
            bm.faces.new((grade_v[j][i], grade_v[j + 1][i], grade_v[j + 1][(i + 1) % seg], grade_v[j][(i + 1) % seg]))
    for v in bm.verts:
        d = math.hypot(v.co.x, v.co.y) / R
        c = (0.3, 0.27, 0.06) if d < 0.15 else (0.07, 0.03, 0.012) if d < 0.8 else (0.28, 0.13, 0.03)
        v[cam] = (*c, 1)
    n = 1100
    for i in range(n):
        a = i * 2.39996
        d = math.sqrt((i + 0.5) / n) * R * 0.97
        k = d / R
        tam = 0.0009 + 0.0009 * k
        aberto = k > 0.8
        z = altura(d)
        normal = Vector((d / R * 0.35 * math.cos(a), d / R * 0.35 * math.sin(a), 1)).normalized()
        m = Matrix.Translation((math.cos(a) * d, math.sin(a) * d, z)) @ Vector((0, 0, 1)).rotation_difference(normal).to_matrix().to_4x4()
        prof = tam * (2.8 if aberto else 1.3)
        res = bmesh.ops.create_cone(bm, cap_ends=False, segments=6, radius1=tam, radius2=tam * (0.55 if aberto else 0.15), depth=prof,
                                    matrix=m @ Matrix.Translation((0, 0, prof / 2)))
        if k < 0.18:
            cor = (0.42, 0.4, 0.08)
        elif aberto:
            cor = (0.78, 0.5, 0.06) if r.random() < 0.6 else (0.4, 0.2, 0.03)
        else:
            cor = (0.11 + r.random() * 0.05, 0.05, 0.015)
        _pinta(res["verts"], cam, cor)
    # receptáculo verde por trás
    res = bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=10, radius=1.0)
    for v in res["verts"]:
        x, y, z = v.co
        v.co = Vector((x * R * 1.0, y * R * 1.0, min(0.0, z) * 0.05 - 0.001))
    _pinta(res["verts"], cam, (0.07, 0.15, 0.035))
    # brácteas: folhinhas pontudas, em duas voltas, enroladas para trás
    for volta, qtd in ((0, 20), (1, 18), (2, 14)):
        for k in range(qtd):
            a = k / qtd * math.tau + volta * 0.18 + r.random() * 0.1
            comp = 0.034 + r.random() * 0.016 - volta * 0.008
            larg = 0.012
            linhas = []
            for j in range(7):
                t = j / 6
                w = larg * (1 - t) ** 0.9 * (0.7 + 0.3 * math.sin(math.pi * min(1, t * 2)))
                x = R * (0.95 - volta * 0.22) + t * comp * (0.85 - volta * 0.2)
                z = -0.004 - volta * 0.012 - t * t * comp * (0.7 + r.random() * 0.5)
                linhas.append([Matrix.Rotation(a, 3, "Z") @ Vector((x, s * w, z + abs(s) * 0.002)) for s in (-1, 0, 1)])
            vs = [[bm.verts.new(p) for p in linha] for linha in linhas]
            for j in range(6):
                for i in range(2):
                    bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            _pinta([v for linha in vs for v in linha], cam, (0.07 + r.random() * 0.04, 0.17 + r.random() * 0.06, 0.04))
    mat_m = material("miolo", (1, 1, 1), aspereza=0.85)
    nos = mat_m.node_tree
    cv = nos.nodes.new("ShaderNodeVertexColor")
    cv.layer_name = "Col"
    nos.links.new(cv.outputs["Color"], nos.nodes["Principled BSDF"].inputs["Base Color"])
    miolo = obj(f"girassol-miolo-{semente}", bm, mat_m)

    # ——— pétalas: duas voltas, cada uma com comprimento, caída, concha e torção próprias
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for volta, qtd in ((0, 18), (1, 17)):
        for k in range(qtd):
            a = (k + volta * 0.5) / qtd * math.tau + (r.random() - 0.5) * 0.12
            comp = (0.068 + r.random() * 0.026) * (1 - volta * 0.06)
            larg = 0.023 + r.random() * 0.007
            sobe = (0.22 if volta == 0 else 0.05) + (r.random() - 0.5) * 0.25
            cai = 0.25 + r.random() * 0.45
            concha = 0.006 + r.random() * 0.004
            torce = (r.random() - 0.5) * 0.7
            linhas = []
            for j in range(11):
                t = j / 10
                linha = []
                for i in range(5):
                    s = i / 4 - 0.5
                    x = R * 0.93 + t * comp
                    y = s * larg
                    z = 0.003 - volta * 0.0035 + sobe * t * comp - cai * (t ** 2.2) * comp * 0.55 + 0.004 * math.sin(math.pi * t)
                    z -= concha * (s * 2) ** 2 * math.sin(math.pi * min(1, t * 1.3))  # bordas curvadas para trás
                    q = Matrix.Rotation(torce * t, 3, "X") @ Vector((0, y, z - 0.003)) + Vector((0, 0, 0.003))
                    p3 = Matrix.Rotation(a, 3, "Z") @ Vector((x, q.y, q.z))
                    linha.append((bm.verts.new(p3), (s + 0.5, t)))
                linhas.append(linha)
            for j in range(10):
                for i in range(4):
                    q = (linhas[j][i], linhas[j][i + 1], linhas[j + 1][i + 1], linhas[j + 1][i])
                    f = bm.faces.new([x[0] for x in q])
                    for l, (_, co) in zip(f.loops, q):
                        l[uv].uv = co
    pet = material("petala", aspereza=0.6, cor_img=os.path.join(TEX, "petala.png"), alfa=True)
    petalas = obj(f"girassol-petalas-{semente}", bm, pet)
    return [miolo, petalas]


def malha_folha():
    """Folha de girassol: dobrada na nervura central e caindo na ponta, com cabinho."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    comp, larg = 0.2, 0.19
    linhas = []
    for j in range(13):
        t = j / 12
        linha = []
        for i in range(7):
            s = i / 6 - 0.5
            dobra = abs(s) * 0.07 * (1 - t * 0.4)  # V da nervura
            onda = 0.006 * math.sin(s * 14 + t * 9) * abs(s) * 2
            borda = -((abs(s) * 2) ** 2.5) * 0.03 * math.sin(math.pi * min(1, t * 1.2))  # bordas caindo
            p = Vector((s * larg, t * comp, dobra + onda + borda - t * t * 0.09))
            linha.append((bm.verts.new(p), (s + 0.5, 0.1 + t * 0.82)))
        linhas.append(linha)
    for j in range(12):
        for i in range(6):
            q = (linhas[j][i], linhas[j][i + 1], linhas[j + 1][i + 1], linhas[j + 1][i])
            f = bm.faces.new([x[0] for x in q])
            for l, (_, co) in zip(f.loops, q):
                l[uv].uv = co
    # cabinho
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.0035, radius2=0.003, depth=0.07,
                                matrix=Matrix.Translation((0, -0.035, 0.005)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    for f in bm.faces:
        if all(v in res["verts"] for v in f.verts):
            for l in f.loops:
                l[uv].uv = (0.5, 0.05)
    mat = material("folha-girassol", aspereza=0.55, cor_img=os.path.join(TEX, "folha-girassol.png"), alfa=True)
    return obj("folha-base", bm, mat)


def copiar(partes, pos, rot_quat, escala, nome):
    novo = bpy.data.objects.new(nome, None)
    bpy.context.scene.collection.objects.link(novo)
    for p in partes:
        c = bpy.data.objects.new(f"{nome}-{p.name}", p.data)  # mesma malha: o glTF reaproveita
        bpy.context.scene.collection.objects.link(c)
        c.parent = novo
    novo.location = pos
    novo.rotation_mode = "QUATERNION"
    novo.rotation_quaternion = rot_quat
    novo.scale = (escala,) * 3
    return novo


def olhar_para(direcao, giro=0.0):
    """Quatérnio que aponta +Z na direção dada (e gira em torno dela)."""
    q = Vector((0, 0, 1)).rotation_difference(Vector(direcao).normalized())
    return q @ Matrix.Rotation(giro, 3, "Z").to_quaternion()


def haste_curva(nome, p0, p1, p2, raio, mat):
    """Haste em curva (Bézier quadrática), mais grossa embaixo."""
    p0, p1, p2 = Vector(p0), Vector(p1), Vector(p2)
    bm = bmesh.new()
    lados, passos = 8, 14
    aneis = []
    for j in range(passos + 1):
        t = j / passos
        c = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
        tg = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        b = tg.orthogonal().normalized()
        n2 = tg.cross(b)
        rr = raio * (1.25 - 0.45 * t)
        aneis.append([bm.verts.new(c + (b * math.cos(i / lados * math.tau) + n2 * math.sin(i / lados * math.tau)) * rr) for i in range(lados)])
    for j in range(passos):
        for i in range(lados):
            bm.faces.new((aneis[j][i], aneis[j][(i + 1) % lados], aneis[j + 1][(i + 1) % lados], aneis[j + 1][i]))
    return obj(nome, bm, mat)


def girassois():
    variantes = [girassol_base(11), girassol_base(37)]
    folha = malha_folha()
    for partes in variantes:
        for p in partes:
            p.location = (100, 100, 100)
    folha.location = (100, 100, 100)
    r = random.Random(21)
    haste = material("haste", (0.07, 0.16, 0.04), aspereza=0.8)
    vaso = material("vaso", (0.62, 0.06, 0.05), aspereza=0.35, verniz=0.4)
    k = 0

    def flor(pos, direcao, escala):
        nonlocal k
        copiar(variantes[k % 2], pos, olhar_para(direcao, r.random() * math.tau), escala, f"g{k}")
        k += 1

    def uma_folha(pos, direcao, escala, cai=0.6):
        nonlocal k
        # a folha cresce em +Y (local): aponta para fora e cai um pouco
        d = Vector(direcao).normalized()
        q = Vector((0, 1, 0)).rotation_difference(Vector((d.x, d.y, 0)).normalized())
        q = q @ Matrix.Rotation(-cai, 3, "X").to_quaternion()
        novo = bpy.data.objects.new(f"folha{k}", folha.data)
        bpy.context.scene.collection.objects.link(novo)
        novo.location = pos
        novo.rotation_mode = "QUATERNION"
        novo.rotation_quaternion = q
        novo.scale = (escala,) * 3
        k += 1

    # guirlanda nos postes da frente: flores olhando para fora e folhas entre elas
    for x in (-LX, LX):
        z = 0.78
        while z < 2.15:
            lado = r.random() - 0.5
            pos = (x + lado * 0.07, YF - 0.05, z)
            flor(pos, (x * 0.25 + lado * 1.4, -1, 0.25 + r.random() * 0.35), 0.72 + r.random() * 0.22)
            uma_folha((x + (r.random() - 0.5) * 0.04, YF - 0.03, z - 0.07), (x * 0.2 + (r.random() - 0.5) * 2, -1, 0), 0.42 + r.random() * 0.15, 1.0 + r.random() * 0.4)
            z += 0.16 + r.random() * 0.06
    # vasos no chão: hastes curvas, folhas e flores inclinadas para fora
    for (vx, vy) in ((-1.95, -1.75), (1.45, -2.0)):
        bm = bmesh.new()
        perfil = [(0.13, 0.0), (0.15, 0.05), (0.19, 0.33), (0.21, 0.36), (0.2, 0.38)]
        seg = 40
        an = [[bm.verts.new((math.cos(i / seg * math.tau) * rr, math.sin(i / seg * math.tau) * rr, z)) for i in range(seg)] for rr, z in perfil]
        for j in range(len(an) - 1):
            for i in range(seg):
                bm.faces.new((an[j][i], an[j][(i + 1) % seg], an[j + 1][(i + 1) % seg], an[j + 1][i]))
        bm.faces.new(list(reversed(an[0])))
        for v in bm.verts:
            v.co += Vector((vx, vy, 0))
        o = obj(f"vaso{vx}", bm, vaso)
        o.modifiers.new("esp", "SOLIDIFY").thickness = 0.008
        # terra
        bm = bmesh.new()
        bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=0.19)
        for v in bm.verts:
            v.co += Vector((vx, vy, 0.34))
        obj(f"terra{vx}", bm, material("terra", (0.12, 0.07, 0.04), aspereza=1.0))
        for i in range(7):
            a = i / 7 * math.tau + r.random()
            h = 0.85 + r.random() * 0.5
            abre = 0.12 + r.random() * 0.1
            topo = Vector((vx + math.cos(a) * abre, vy + math.sin(a) * abre - 0.05, h))
            # a cabeça pende para fora e para a frente
            dirf = Vector((math.cos(a) * 0.7, math.sin(a) * 0.4 - 1.0, 0.2 + r.random() * 0.3)).normalized()
            pe = Vector((vx + math.cos(a) * 0.03, vy + math.sin(a) * 0.03, 0.33))
            meio = Vector((pe.x + math.cos(a) * 0.02, pe.y + math.sin(a) * 0.02, h * 0.7))
            nuca = topo - dirf * 0.03
            haste_curva(f"haste{k}", pe, meio, nuca, 0.0075, haste)
            flor(topo, dirf, 0.9 + r.random() * 0.3)
            for f in range(3):
                t = 0.25 + f * 0.2 + r.random() * 0.06
                c = (1 - t) ** 2 * pe + 2 * (1 - t) * t * meio + t * t * nuca
                ang = a + f * 2.4 + (r.random() - 0.5) * 0.6
                uma_folha(c, (math.cos(ang), math.sin(ang), 0), 0.75 + r.random() * 0.3, 0.6 + r.random() * 0.5)
    # a estante é vitrine de doces (montada no site): nada de flores em cima dela
    for partes in variantes:
        for p in partes:
            bpy.data.objects.remove(p)
    bpy.data.objects.remove(folha)


def previa():
    c = bpy.context.scene
    cd = bpy.data.cameras.new("cam")
    cd.lens = 35
    cam = bpy.data.objects.new("cam", cd)
    c.collection.objects.link(cam)
    c.camera = cam
    cam.location = (3.4, -8.6, 1.85)
    cam.rotation_euler = (Vector((0, 0, 1.3)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30)
    obj("chao", bm, material("grama", (0.2, 0.3, 0.1), aspereza=0.9))
    c.render.resolution_x, c.render.resolution_y = 1280, 720
    c.cycles.samples = 48
    c.cycles.use_denoising = True
    c.view_settings.view_transform = "AgX"
    c.render.filepath = os.path.join(SAIDA, "barraca.png")
    bpy.ops.render.render(write_still=True)


limpar()
estrutura()
lona()
mesa_e_toalha()
estante()
faixa()
cardapio()
girassois()
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, "barraca.glb"), export_format="GLB", use_selection=True,
                          export_apply=True, export_yup=True, export_vertex_color="ACTIVE")
print("EXPORTADO barraca")
if PREVIA:
    previa()
print("FIM")
