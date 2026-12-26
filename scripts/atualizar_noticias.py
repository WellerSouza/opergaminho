#!/usr/bin/env python3
"""
Busca notícias em feeds RSS públicos e grava data/noticias.json.
Roda de graça no GitHub Actions (veja .github/workflows/noticias.yml).
Usa só a biblioteca padrão do Python: nada para instalar.

Por respeito aos direitos autorais, guardamos SÓ título, fonte, data e link.
O texto completo fica no site de origem.
"""
import json, re, sys, unicodedata, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parent.parent / "data" / "noticias.json"
MAX_NOTICIAS = 120
DIAS_GUARDADOS = 30

# Adicione ou tire feeds à vontade. "filtrar": True = só entra se falar do universo da série.
FEEDS = [
    {"url": "https://news.google.com/rss/search?q=%22Harry+Potter%22&hl=pt-BR&gl=BR&ceid=BR:pt-419", "fonte": None, "filtrar": False},
    {"url": "https://news.google.com/rss/search?q=%22Harry+Potter%22+HBO&hl=en-US&gl=US&ceid=US:en", "fonte": None, "filtrar": False},
    {"url": "https://www.mugglenet.com/feed/", "fonte": "MuggleNet", "filtrar": False},
    {"url": "https://www.the-leaky-cauldron.org/feed/", "fonte": "The Leaky Cauldron", "filtrar": False},
    {"url": "https://potterish.com/feed/", "fonte": "Potterish", "filtrar": False},
]

PALAVRAS_UNIVERSO = ["harry potter", "hogwarts", "wizarding", "mundo bruxo", "animais fantasticos",
                     "fantastic beasts", "rowling", "quidditch", "potterhead", "voldemort", "dumbledore"]

CATEGORIAS = [  # a primeira que bater vence
    ("jogos",  ["hogwarts legacy", "jogo", "game", "videogame", "quidditch champions", "playstation", "xbox", "nintendo"]),
    ("elenco", ["elenco", "cast", "ator", "atriz", "actor", "actress", "mclaughlin", "stanton", "stout",
                "paapa essiedu", "john lithgow", "nick frost", "janet mcteer", "entrevista", "interview"]),
    ("livros", ["livro", "book", "edicao", "edicoes", "edition", "ilustrada", "ilustrado", "illustrated", "rocco", "bloomsbury", "scholastic", "audiolivro", "audiobook"]),
    ("serie",  ["serie", "series", "hbo", "max", "episodio", "episode", "temporada", "season", "trailer", "estreia", "premiere", "showrunner"]),
]

UA = "Mozilla/5.0 (compatible; OPergaminhoBot/1.0; app de fas)"


def sem_acento(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def limpar(t):
    t = re.sub(r"<[^>]+>", "", t or "")
    return re.sub(r"\s+", " ", t).strip()


def data_iso(txt):
    if not txt:
        return datetime.now(timezone.utc).isoformat()
    try:
        d = parsedate_to_datetime(txt)
    except Exception:
        try:
            d = datetime.fromisoformat(txt.replace("Z", "+00:00"))
        except Exception:
            return datetime.now(timezone.utc).isoformat()
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc).isoformat()


def categoria(titulo):
    t = sem_acento(titulo)
    for cat, palavras in CATEGORIAS:
        if any(re.search(r"\b" + re.escape(p) + r"(s|es)?\b", t) for p in palavras):
            return cat
    return "geral"


def baixar(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


def ler_feed(cfg):
    raiz = ET.fromstring(baixar(cfg["url"]))
    itens = []
    atom = "{http://www.w3.org/2005/Atom}"
    for it in raiz.iter("item"):  # RSS 2.0
        titulo = limpar(it.findtext("title"))
        link = (it.findtext("link") or "").strip()
        fonte = cfg["fonte"] or limpar(it.findtext("source")) or ""
        if not cfg["fonte"] and fonte and titulo.endswith(" - " + fonte):  # Google Notícias põe " - Fonte" no fim
            titulo = titulo[: -len(" - " + fonte)]
        itens.append({"titulo": titulo, "link": link, "fonte": fonte, "data": data_iso(it.findtext("pubDate"))})
    for it in raiz.iter(atom + "entry"):  # Atom
        el = it.find(atom + "link")
        itens.append({"titulo": limpar(it.findtext(atom + "title")), "link": el.get("href") if el is not None else "",
                      "fonte": cfg["fonte"] or "", "data": data_iso(it.findtext(atom + "updated"))})
    if cfg["filtrar"]:
        itens = [i for i in itens if any(p in sem_acento(i["titulo"]) for p in PALAVRAS_UNIVERSO)]
    return itens


def chave(n):
    return re.sub(r"[^a-z0-9]", "", sem_acento(n["titulo"]))[:70]


def main():
    antigas = []
    if ARQUIVO.exists():
        try:
            antigas = json.loads(ARQUIVO.read_text(encoding="utf-8")).get("noticias", [])
        except Exception:
            pass

    novas, ok = [], 0
    for cfg in FEEDS:
        try:
            itens = ler_feed(cfg)
            novas += itens
            ok += 1
            print(f"OK   {len(itens):3d}  {cfg['url']}")
        except Exception as e:
            print(f"ERRO      {cfg['url']}: {e}", file=sys.stderr)

    if ok == 0:
        print("Nenhum feed respondeu; mantendo o arquivo como está.")
        return

    limite = datetime.now(timezone.utc) - timedelta(days=DIAS_GUARDADOS)
    vistas, final = set(), []
    for n in sorted(novas + antigas, key=lambda x: x.get("data", ""), reverse=True):
        if not n.get("titulo") or not str(n.get("link", "")).startswith("http"):
            continue
        try:
            if datetime.fromisoformat(n["data"]) < limite:
                continue
        except Exception:
            continue
        k = chave(n)
        if k in vistas:
            continue
        vistas.add(k)
        n["categoria"] = categoria(n["titulo"])
        final.append({c: n[c] for c in ("titulo", "link", "fonte", "data", "categoria")})
        if len(final) >= MAX_NOTICIAS:
            break

    ARQUIVO.parent.mkdir(parents=True, exist_ok=True)
    ARQUIVO.write_text(json.dumps({"atualizado": datetime.now(timezone.utc).isoformat(), "noticias": final},
                                  ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Gravadas {len(final)} notícias em {ARQUIVO}")


if __name__ == "__main__":
    main()
