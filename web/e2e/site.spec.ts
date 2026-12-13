import { test, expect } from "@playwright/test";

const WHATS_ENCOMENDA =
  "https://wa.me/5561996349831?text=" +
  encodeURIComponent("Olá, Manu! Vi seu site e quero fazer uma encomenda 🍫");

const NOMES_DOCES = ["Brigadeiro", "Beijinho", "Brigadeiro de amendoim", "Morango do amor", "Bolos no pote", "Caixas de doces"];

test("página abre em pt-BR", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});

test.describe("abertura", () => {
  test("mostra o slogan como título principal", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Doces que aquecem o coração");
  });

  test("tem o botão de encomenda pelo WhatsApp", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(`#abertura a[href="${WHATS_ENCOMENDA}"]`)).toBeVisible();
  });
});

test.describe("barraca em 3D atrás da página", () => {
  test("o canvas fica atrás de tudo, escondido do leitor de tela e sem bloquear cliques", async ({ page }) => {
    await page.goto("/");
    const cena = page.locator(".cena");
    await expect(cena).toHaveAttribute("aria-hidden", "true");
    await expect(cena.locator("canvas")).toHaveCount(1, { timeout: 60000 });
    expect(await cena.evaluate((el) => Number(getComputedStyle(el).zIndex))).toBeLessThan(0);
    // o botão principal continua clicável por cima da cena
    const botao = page.locator(`#abertura a[href="${WHATS_ENCOMENDA}"]`);
    const caixa = (await botao.boundingBox())!;
    const noTopo = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href"),
      [caixa.x + caixa.width / 2, caixa.y + caixa.height / 2],
    );
    expect(noTopo).toBe(WHATS_ENCOMENDA);
  });

  test("se o 3D cair (celular sem memória de vídeo), a foto da barraca entra no lugar", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    // o aviso de queda é instalado quando o canvas nasce: não precisa esperar a cena terminar de carregar
    await expect(page.locator(".cena canvas")).toHaveCount(1, { timeout: 60000 });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>(".cena canvas")!.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(page.locator(".cena img")).toHaveCount(1);
    await expect(page.locator(".cena canvas")).toHaveCount(0);
  });

  test("cada seção marca uma parada da câmera", async ({ page }) => {
    await page.goto("/");
    const paradas = await page.locator("[data-parada]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.parada));
    expect(paradas).toEqual(["abertura", "quem-faz", "doce-0", "doce-1", "doce-2", "doce-3", "doce-4", "doce-5", "festas", "como-encomendar", "final"]);
  });
});

test.describe("mesa de doces", () => {
  test("mostra as fichas dos 6 doces na ordem, sem preço", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#doces nav button")).toHaveText(NOMES_DOCES);
    await expect(page.locator("#doces")).not.toContainText("R$");
  });

  test("ao rolar, o doce da mesa muda e o botão pede aquele doce", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator('[data-parada="doce-3"]').evaluate((el) =>
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: "instant" }),
    );
    await expect(page.locator("#doces h3")).toHaveText("Morango do amor");
    const pedido =
      "https://wa.me/5561996349831?text=" + encodeURIComponent("Olá, Manu! Vi seu site e quero encomendar morango do amor 🍫");
    await expect(page.locator(`#doces a[href="${pedido}"]`)).toBeVisible();
    await expect(page.locator('#doces nav button[aria-current="true"]')).toHaveText("Morango do amor");
  });

  test("a ficha leva direto ao doce", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.locator("#doces").scrollIntoViewIfNeeded();
    await page.locator("#doces nav button", { hasText: "Bolos no pote" }).click();
    await expect(page.locator("#doces h3")).toHaveText("Bolos no pote");
  });

  test("a roda do mouse continua com o navegador (sem rolagem sequestrada)", async ({ page }) => {
    await page.goto("/");
    await page.locator('[data-parada="doce-1"]').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      (window as unknown as { rodaBloqueada: boolean }).rodaBloqueada = false;
      window.addEventListener("wheel", (e) => {
        if (e.defaultPrevented) (window as unknown as { rodaBloqueada: boolean }).rodaBloqueada = true;
      });
    });
    await page.mouse.move(1000, 500);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as unknown as { rodaBloqueada: boolean }).rodaBloqueada)).toBe(false);
  });
});

test.describe("festas", () => {
  const WHATS_FESTA =
    "https://wa.me/5561996349831?text=" + encodeURIComponent("Olá, Manu! Quero encomendar doces para uma festa 🎉");

  test("a seção de festas leva à mensagem de festa", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(`#festas a[href="${WHATS_FESTA}"]`)).toHaveCount(1);
  });

  test("as fotos da barraca ficam no varal, com legenda", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#festas figure")).toHaveCount(7);
    await expect(page.locator("#festas figcaption").first()).toHaveText("Cardápio de festa junina");
  });

  test("no celular a página nunca rola para o lado", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const larguras = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, tela: window.innerWidth }));
    expect(larguras.rolagem).toBeLessThanOrEqual(larguras.tela);
  });
});

test.describe("como encomendar, final e botão flutuante", () => {
  test("explica que dá para receber em casa ou retirar", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#como-encomendar")).toContainText("entrega");
    await expect(page.locator("#como-encomendar")).toContainText("retirada");
  });

  test("o final leva ao Instagram da Manu", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('#final a[href="https://www.instagram.com/doceesdamanu_/"]')).toHaveCount(1);
  });

  test("o botão flutuante some na abertura e na mesa, aparece nas festas e some no final", async ({ page }) => {
    // sem a rolagem suave do CSS: dois saltos seguidos não brigam entre si
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    // escondido = inerte na hora (fora do teclado e do leitor de tela); a animação de sumir vem depois
    const caixa = page.getByTestId("botao-flutuante").locator("..");
    await expect(caixa).toHaveAttribute("inert");

    await page.locator('[data-parada="doce-2"]').scrollIntoViewIfNeeded();
    await expect(caixa).toHaveAttribute("inert");

    await page.locator("#festas figure").first().scrollIntoViewIfNeeded();
    await expect(caixa).not.toHaveAttribute("inert", { timeout: 15000 });
    await expect(page.getByTestId("botao-flutuante")).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(caixa).toHaveAttribute("inert", { timeout: 15000 });
  });
});

test.describe("SEO e compartilhamento", () => {
  test("título e descrição falam de doces gourmet em Brasília", async ({ page }) => {
    await page.goto("/");
    const titulo = await page.title();
    expect(titulo).toContain("Manu Doces Gourmet");
    expect(titulo).toContain("Brasília");
    const descricao = await page.locator('meta[name="description"]').getAttribute("content");
    expect(descricao).toBeTruthy();
    expect(descricao!.length).toBeLessThanOrEqual(160);
  });

  test("a prévia de compartilhamento usa a og.jpg", async ({ page }) => {
    await page.goto("/");
    const imagem = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(imagem).toMatch(/\/og\.jpg$/);
  });

  test("tem dados estruturados de confeitaria que atende Brasília, sem endereço", async ({ page }) => {
    await page.goto("/");
    const bruto = await page.locator('script[type="application/ld+json"]').textContent();
    const dados = JSON.parse(bruto!);
    expect(dados["@type"]).toBe("Bakery");
    expect(dados.name).toBe("Manu Doces Gourmet");
    expect(dados.telephone).toBe("+55 61 99634-9831");
    expect(dados.sameAs).toEqual(["https://www.instagram.com/doceesdamanu_/"]);
    expect(dados.areaServed).toBe("Brasília, DF e região");
    expect(dados.address).toBeUndefined();
  });

  test("sitemap e robots respondem", async ({ request }) => {
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    expect((await request.get("/robots.txt")).status()).toBe(200);
  });
});

test.describe("acessibilidade", () => {
  test("com movimento reduzido, todo título de seção aparece", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const opacidades = await page.$$eval("section h2", (titulos) =>
      titulos.map((h) => {
        let el: Element | null = h;
        let o = 1;
        while (el) {
          o *= Number(getComputedStyle(el).opacity);
          el = el.parentElement;
        }
        return o;
      }),
    );
    expect(opacidades.length).toBe(5);
    for (const o of opacidades) expect(o).toBe(1);
  });

  test("toda imagem tem texto alternativo", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator("img:not([alt])").count()).toBe(0);
  });

  test("todo link do WhatsApp abre em outra aba", async ({ page }) => {
    await page.goto("/");
    const links = page.locator('a[href^="https://wa.me/"]');
    expect(await links.count()).toBeGreaterThanOrEqual(5);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("target", "_blank");
    }
  });

  test("dá para fazer o doce pular pelo teclado", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Fazer o doce pular" })).toHaveCount(1);
  });
});
