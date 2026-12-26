import { firebaseConfig, CHAVE_PIX, LINK_APOIO, AFILIADOS, ANUNCIOS_ATIVOS, ESTREIA, NOTICIAS_URL } from "./config.js";

// Dentro do APK (Capacitor) o app roda como aplicativo nativo
const NO_APK = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const URL_NOTICIAS = NOTICIAS_URL || "data/noticias.json";

const $ = (s) => document.querySelector(s);
const FB = "https://www.gstatic.com/firebasejs/10.14.1/";

const CATEGORIAS = [
  { id: "todas", nome: "Destaques" },
  { id: "serie", nome: "Série" },
  { id: "elenco", nome: "Elenco" },
  { id: "livros", nome: "Livros" },
  { id: "jogos", nome: "Jogos" },
  { id: "geral", nome: "Mundo bruxo" },
];
const NOME_CAT = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.nome]));
const LETRA_CAT = { serie: "S", elenco: "E", livros: "L", jogos: "J", geral: "✦" };

let auth = null, fb = null;
let usuario = null;          // usuário do Firebase (ou null)
let modoCadastro = false;
let noticias = [];
let categoria = "todas";
let promptInstalar = null;

// ------------------------------------------------------------- utilidades
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const linkSeguro = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2600);
}

function haQuanto(iso) {
  const d = new Date(iso); if (isNaN(d)) return "";
  const min = Math.round((Date.now() - d) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const dias = Math.round(h / 24);
  if (dias === 1) return "ontem";
  if (dias < 7) return `há ${dias} dias`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

// ------------------------------------------------------------- favoritos (no próprio aparelho, grátis)
const chaveSalvos = () => `salvos:${usuario?.uid || "visitante"}`;
function lerSalvos() { try { return JSON.parse(localStorage.getItem(chaveSalvos())) || []; } catch { return []; } }
function gravarSalvos(l) { try { localStorage.setItem(chaveSalvos(), JSON.stringify(l)); } catch {} }
function alternarSalvo(n) {
  const l = lerSalvos();
  const i = l.findIndex((x) => x.link === n.link);
  if (i >= 0) { l.splice(i, 1); toast("Removida dos salvos"); } else { l.unshift(n); toast("Notícia salva"); }
  gravarSalvos(l); render();
}

// ------------------------------------------------------------- telas
function mostrarLogin() { $("#tela-app").hidden = true; $("#tela-login").hidden = false; }
function mostrarApp() {
  $("#tela-login").hidden = true; $("#tela-app").hidden = false;
  const nome = usuario?.displayName || usuario?.email;
  $("#perfil-info").textContent = !firebaseConfig
    ? "Modo demonstração: o login será ativado quando você colar a configuração do Firebase no config.js."
    : nome ? `Você entrou como ${nome}.` : "Você está lendo sem conta. Crie uma conta grátis para guardar suas notícias salvas.";
  $("#btn-sair").textContent = usuario ? "Sair" : "Entrar ou criar conta";
  carregarNoticias();
}

function trocarAba(aba) {
  document.querySelectorAll(".rodape button").forEach((b) => b.classList.toggle("ativo", b.dataset.aba === aba));
  document.querySelectorAll(".aba").forEach((a) => (a.hidden = a.id !== `aba-${aba}`));
  $("#categorias").hidden = aba !== "noticias";
  if (aba === "salvos") renderSalvos();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------- notícias
async function carregarNoticias(forcar = false) {
  const btn = $("#btn-atualizar");
  btn.classList.add("girando");
  try {
    const r = await fetch(`${URL_NOTICIAS}?t=${forcar ? Date.now() : Math.floor(Date.now() / 600000)}`);
    const dados = await r.json();
    noticias = (dados.noticias || []).filter((n) => n.titulo && n.link);
    $("#atualizado").textContent = dados.atualizado ? `Atualizado ${haQuanto(dados.atualizado)}` : "";
    if (forcar) toast("Notícias atualizadas");
  } catch {
    if (!noticias.length) $("#lista").innerHTML = `<p class="vazio">Sem conexão. Tente de novo em instantes.</p>`;
  } finally {
    btn.classList.remove("girando");
    render();
  }
}

function iconeSalvar(on) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>`;
}

function htmlItem(n, salvos) {
  const on = salvos.some((s) => s.link === n.link);
  const cat = n.categoria || "geral";
  return `<div class="item">
    <a class="corpo" href="${esc(linkSeguro(n.link))}" target="_blank" rel="noopener">
      <div class="mini ${esc(cat)}" aria-hidden="true">${LETRA_CAT[cat] || "✦"}</div>
      <div class="info">
        <span class="meta">${esc(NOME_CAT[cat] || "Mundo bruxo")} · ${esc(haQuanto(n.data))}</span>
        <span class="titulo">${esc(n.titulo)}</span>
        <span class="fonte-mini">${esc(n.fonte || "")}</span>
      </div>
    </a>
    <button class="salvar ${on ? "on" : ""}" data-link="${esc(n.link)}" aria-label="${on ? "Remover dos salvos" : "Salvar notícia"}" aria-pressed="${on}">${iconeSalvar(on)}</button>
  </div>`;
}

function render() {
  const salvos = lerSalvos();
  const lista = categoria === "todas" ? noticias : noticias.filter((n) => n.categoria === categoria);
  if (!lista.length) { $("#lista").innerHTML = `<p class="vazio">Nenhuma notícia nesta categoria ainda.</p>`; return; }
  const [d, ...resto] = lista;
  const destaque = `<a class="destaque" href="${esc(linkSeguro(d.link))}" target="_blank" rel="noopener">
      <div class="destaque-arte" aria-hidden="true">
        <svg width="130" height="95" viewBox="0 0 150 110" fill="none" stroke="#C9A24A" stroke-width="2" stroke-linejoin="round"><path d="M5 105h140"/><path d="M20 105V55l10-15 10 15v50"/><path d="M110 105V50l10-18 10 18v55"/><path d="M45 105V65h60v40"/><path d="M60 65V35l15-25 15 25v30"/><path d="M68 105V88a7 7 0 0 1 14 0v17"/><circle cx="120" cy="18" r="6"/></svg>
      </div>
      <div class="destaque-texto">
        <span class="selo">${esc((NOME_CAT[d.categoria] || "Destaque").toUpperCase())}</span>
        <h2>${esc(d.titulo)}</h2>
        <span class="fonte">${esc(d.fonte || "")} · ${esc(haQuanto(d.data))}</span>
      </div>
    </a>`;
  $("#lista").innerHTML = destaque + resto.map((n) => htmlItem(n, salvos)).join("");
}

function renderSalvos() {
  const salvos = lerSalvos();
  $("#lista-salvos").innerHTML = salvos.length
    ? salvos.map((n) => htmlItem(n, salvos)).join("")
    : `<p class="vazio">Toque no marcador de uma notícia para guardá-la aqui.</p>`;
}

function renderCategorias() {
  $("#categorias").innerHTML = CATEGORIAS.map((c) =>
    `<button class="chip ${c.id === categoria ? "ativo" : ""}" data-cat="${c.id}">${c.nome}</button>`).join("");
}

function renderContagem() {
  const alvo = new Date(ESTREIA.data);
  const dias = Math.ceil((alvo - Date.now()) / 86400000);
  const el = $("#contagem");
  if (dias > 1) { el.innerHTML = `Faltam <strong>${dias} dias</strong> para ${esc(ESTREIA.texto)}`; el.hidden = false; }
  else if (dias === 1) { el.innerHTML = `<strong>Amanhã</strong> é ${esc(ESTREIA.texto)}!`; el.hidden = false; }
  else if (dias === 0) { el.innerHTML = `<strong>Hoje</strong> é ${esc(ESTREIA.texto)}!`; el.hidden = false; }
  else el.hidden = true;
}

function renderApoio() {
  const lApoio = $("#link-apoio");
  if (LINK_APOIO) lApoio.href = LINK_APOIO; else lApoio.closest(".card-apoio").hidden = true;
  const box = $("#afiliados");
  if (AFILIADOS.length) {
    box.innerHTML = AFILIADOS.map((a) =>
      `<a class="afiliado" href="${esc(linkSeguro(a.link))}" target="_blank" rel="noopener sponsored">${esc(a.nome)}<span aria-hidden="true">›</span></a>`).join("");
  } else box.closest(".card-apoio").hidden = true;
  if (ANUNCIOS_ATIVOS) { $("#anuncio").hidden = false; document.querySelector("main").style.paddingBottom = "140px"; }
}

// ------------------------------------------------------------- login (Firebase, plano grátis)
function msg(t, ok = false) { const m = $("#msg-login"); m.textContent = t; m.classList.toggle("ok", ok); }

const ERROS = {
  "auth/invalid-email": "E-mail inválido.",
  "auth/missing-password": "Digite a senha.",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/email-already-in-use": "Este e-mail já tem conta. Toque em Entrar.",
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "Não existe conta com esse e-mail.",
  "auth/too-many-requests": "Muitas tentativas. Espere um pouco e tente de novo.",
  "auth/network-request-failed": "Sem conexão com a internet.",
  "auth/popup-closed-by-user": "Login com Google cancelado.",
};
const erro = (e) => ERROS[e?.code] || "Algo deu errado. Tente de novo.";

async function iniciarFirebase() {
  const [{ initializeApp }, a] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js")]);
  fb = a;
  auth = a.getAuth(initializeApp(firebaseConfig));
  auth.languageCode = "pt";
  a.getRedirectResult(auth).catch(() => {});
  a.onAuthStateChanged(auth, (u) => {
    usuario = u;
    if (u || sessionStorage.getItem("visitante")) mostrarApp(); else mostrarLogin();
  });
}

function ligarLogin() {
  $("#btn-alternar").onclick = () => {
    modoCadastro = !modoCadastro;
    $("#titulo-form").textContent = modoCadastro ? "Criar conta" : "Entrar";
    $("#btn-entrar").textContent = modoCadastro ? "Criar conta" : "Entrar";
    $("#txt-alternar").textContent = modoCadastro ? "Já tem conta?" : "Novo por aqui?";
    $("#btn-alternar").textContent = modoCadastro ? "Entrar" : "Criar conta grátis";
    $("#senha").autocomplete = modoCadastro ? "new-password" : "current-password";
    msg("");
  };

  $("#form-login").onsubmit = async (ev) => {
    ev.preventDefault();
    const email = $("#email").value.trim(), senha = $("#senha").value;
    const b = $("#btn-entrar"); b.disabled = true; msg("");
    try {
      if (modoCadastro) await fb.createUserWithEmailAndPassword(auth, email, senha);
      else await fb.signInWithEmailAndPassword(auth, email, senha);
    } catch (e) { msg(erro(e)); }
    b.disabled = false;
  };

  $("#btn-esqueci").onclick = async () => {
    const email = $("#email").value.trim();
    if (!email) return msg("Digite seu e-mail acima e toque de novo em “Esqueci minha senha”.");
    try { await fb.sendPasswordResetEmail(auth, email); msg("Enviamos um link para redefinir a senha. Veja seu e-mail (e o spam).", true); }
    catch (e) { msg(erro(e)); }
  };

  $("#btn-google").onclick = async () => {
    const prov = new fb.GoogleAuthProvider();
    try { await fb.signInWithPopup(auth, prov); }
    catch (e) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"].includes(e.code)) fb.signInWithRedirect(auth, prov);
      else msg(erro(e));
    }
  };

  $("#btn-visitante").onclick = () => { sessionStorage.setItem("visitante", "1"); mostrarApp(); };
}

// ------------------------------------------------------------- eventos gerais
function ligarApp() {
  document.querySelectorAll(".rodape button").forEach((b) => (b.onclick = () => trocarAba(b.dataset.aba)));
  $("#btn-menu").onclick = () => trocarAba("perfil");
  $("#btn-atualizar").onclick = () => carregarNoticias(true);
  $("#categorias").onclick = (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    categoria = c.dataset.cat; renderCategorias(); render();
  };
  document.addEventListener("click", (e) => {
    const s = e.target.closest(".salvar"); if (!s) return;
    const n = noticias.find((x) => x.link === s.dataset.link) || lerSalvos().find((x) => x.link === s.dataset.link);
    if (n) { alternarSalvo(n); if (!$("#aba-salvos").hidden) renderSalvos(); }
  });
  $("#btn-pix").onclick = async () => {
    try { await navigator.clipboard.writeText(CHAVE_PIX); toast("Chave Pix copiada. Obrigado!"); }
    catch { toast(`Chave Pix: ${CHAVE_PIX}`); }
  };
  $("#btn-sair").onclick = async () => {
    sessionStorage.removeItem("visitante");
    if (auth && usuario) await fb.signOut(auth);
    if (!firebaseConfig) return toast("Login desativado no modo demonstração");
    mostrarLogin();
  };

  // Instalar como app
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptInstalar = e; $("#btn-instalar").hidden = false; });
  $("#btn-instalar").onclick = async () => { if (!promptInstalar) return; promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $("#btn-instalar").hidden = true; };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;
  $("#dica-ios").hidden = !ios;
}

// ------------------------------------------------------------- início
renderCategorias(); renderContagem(); renderApoio(); ligarApp(); ligarLogin();
if (NO_APK) {
  // O Google não permite login pelo Google dentro de apps desse tipo; no APK fica o login por e-mail.
  $("#btn-google").hidden = true;
  $("#btn-instalar").hidden = true; $("#dica-ios").hidden = true;
} else if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

if (firebaseConfig) iniciarFirebase().catch(() => { toast("Não foi possível carregar o login"); mostrarApp(); });
else mostrarApp();
