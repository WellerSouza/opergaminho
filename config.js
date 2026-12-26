// =====================================================================
//  CONFIGURAÇÕES DO PERGAMINHO — é só este arquivo que você precisa editar
// =====================================================================

// 1) FIREBASE (login). Cole aqui o objeto que o Firebase te mostrar em
//    Configurações do projeto > Seus apps > App da Web > "firebaseConfig".
//    Enquanto ficar null, o app roda em "modo demonstração" (sem login).
export const firebaseConfig = null;
/* Exemplo de como fica depois de colar:
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "opergaminho.firebaseapp.com",
  projectId: "opergaminho",
  storageBucket: "opergaminho.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
*/

// 2) PIX para doações (sua chave: e-mail, celular ou chave aleatória).
export const CHAVE_PIX = "f8ec4fb2-0518-4e4c-a269-536bb618f674";

// 3) Link da sua página de apoio mensal (Apoia.se, Catarse, Ko-fi...). Vazio = esconde o botão.
export const LINK_APOIO = "";

// 4) Links de AFILIADO (Amazon Associados etc.). Troque os links pelos SEUS links de afiliado.
//    Só produtos oficiais/licenciados!
export const AFILIADOS = [
  // { nome: "Box dos livros (edição brasileira)", link: "https://amzn.to/SEU-LINK" },
  // { nome: "Edição ilustrada — volume 1", link: "https://amzn.to/SEU-LINK" },
];

// 5) ANÚNCIOS: mude para true depois que o Google AdSense aprovar o site
//    e você colar o código nos dois lugares marcados no index.html.
export const ANUNCIOS_ATIVOS = false;

// 6) Endereço das notícias. Deixe vazio: o robô do APK preenche sozinho com o seu site do GitHub Pages.
export const NOTICIAS_URL = "";

// 7) Contagem regressiva para a estreia (some sozinha depois da data).
export const ESTREIA = { data: "2026-12-25T00:00:00-03:00", texto: "a estreia da nova série" };
