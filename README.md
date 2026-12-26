# O Pergaminho — app de notícias para fãs (100% grátis)

App de fãs, **não oficial**, que funciona como aplicativo no celular (PWA): o fã abre o link, toca em
"Adicionar à tela inicial" e pronto, vira um ícone com tela cheia. Sem loja, sem custo.

| Parte | Serviço gratuito |
|---|---|
| Hospedagem do app | GitHub Pages |
| Notícias atualizadas de hora em hora | GitHub Actions (roda `scripts/atualizar_noticias.py`) |
| Login com e-mail/senha e Google | Firebase Authentication (plano Spark, sem cartão) |
| Notícias salvas | No próprio celular do usuário |
| Dinheiro | Pix, Apoia.se, afiliados e, mais tarde, AdSense |

---

## PASSO 1 — Criar conta no GitHub (grátis)
1. Entre em **github.com** e clique em **Sign up**. Escolha um nome de usuário (ele vai aparecer no endereço do app).

## PASSO 2 — Subir os arquivos
1. No GitHub, clique em **+ › New repository**.
2. Nome: `opergaminho`. Marque **Public** (precisa ser público para o Pages e o Actions saírem de graça). Clique em **Create repository**.
3. Clique em **uploading an existing file**, arraste **todos os arquivos e pastas** do zip e clique em **Commit changes**.
4. ⚠️ A pasta `.github` começa com ponto e às vezes fica **escondida** no computador e não sobe. Para garantir:
   - Clique em **Add file › Create new file**.
   - No nome, digite exatamente: `.github/workflows/noticias.yml`
   - Cole o conteúdo do arquivo `noticias.yml` que veio no zip e clique em **Commit changes**.

## PASSO 3 — Colocar o app no ar (GitHub Pages)
1. No repositório: **Settings › Pages**.
2. Em *Source* escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**, e clique em **Save**.
3. Em 1–2 minutos o app estará em: `https://SEU-USUARIO.github.io/opergaminho/`

Nesse momento o app já funciona em **modo demonstração**, sem login.

## PASSO 4 — Ligar a atualização automática das notícias
1. **Settings › Actions › General**, desça até *Workflow permissions*, marque **Read and write permissions** e clique em **Save**.
2. Vá na aba **Actions**, clique em **Atualizar notícias** e depois em **Run workflow** para rodar a primeira vez.
3. A partir daí ele roda sozinho de hora em hora.
   - Se um dia chegar um e-mail do GitHub dizendo que o agendamento foi pausado por inatividade, é só entrar em **Actions** e clicar em **Enable**.
   - Para mudar as fontes de notícia, edite a lista `FEEDS` em `scripts/atualizar_noticias.py`.

## PASSO 5 — Ligar o login (Firebase, grátis)
1. Entre em **console.firebase.google.com** com sua conta Google e clique em **Criar projeto** (nome: `opergaminho`). Pode desativar o Google Analytics. O plano é o **Spark (gratuito)**: não precisa de cartão.
2. Menu **Criação › Authentication › Vamos começar**. Na aba *Método de login*, ative **E-mail/senha** e **Google**.
3. Ainda em Authentication: **Configurações › Domínios autorizados › Adicionar domínio**, e digite `SEU-USUARIO.github.io`.
4. Clique na engrenagem **Configurações do projeto**. Em *Seus apps*, clique no ícone **</>** (Web), dê um nome e registre.
5. Copie o bloco `firebaseConfig = { ... }` que aparecer.
6. No GitHub, abra `config.js`, clique no lápis ✏️, troque `export const firebaseConfig = null;` pelo bloco copiado (mantendo o `export const`) e clique em **Commit changes**.

> É normal essa configuração ficar visível no código. Ela não é senha; a segurança fica nas regras do Firebase.

## PASSO 6 — Preencher seus dados de apoio
Ainda no `config.js`:
- `CHAVE_PIX`: sua chave Pix.
- `LINK_APOIO`: seu link do Apoia.se, Catarse ou Ko-fi (criar conta é grátis).
- `AFILIADOS`: seus links de afiliado (veja abaixo).

Abra também o `privacidade.html` e preencha [SEU NOME] e [SEU E-MAIL].

## PASSO 7 — Instalar no celular e divulgar
- **Android (Chrome):** abra o link, vá em **Perfil › Instalar o app no celular** ou no menu ⋮ › *Instalar app*.
- **iPhone (Safari):** botão Compartilhar › *Adicionar à Tela de Início*.
- Divulgue o link no TikTok, Instagram, Reddit, Discord e grupos de fãs, **principalmente na semana da estreia (25/12)**.

---

## PASSO 8 — APK para Android, com link para compartilhar (grátis)
O robô `.github/workflows/apk.yml` monta o APK nos computadores do GitHub e publica um **link fixo**:

```
https://github.com/SEU-USUARIO/opergaminho/releases/download/apk/opergaminho.apk
```

1. **Coloque a chave nos Secrets.** Abra o arquivo `SEGREDOS-DO-APK-NAO-COMPARTILHE.txt` (ele veio separado do zip). No GitHub, vá em **Settings › Secrets and variables › Actions › New repository secret** e crie os dois secrets que estão no arquivo: `KEYSTORE_PASSWORD` e `KEYSTORE_BASE64`.
   - ⚠️ **Nunca suba esse arquivo para o repositório.** Guarde uma cópia num lugar seguro, como o seu Google Drive pessoal.
2. Confira se `assets/` e `.github/workflows/apk.yml` estão no repositório. Se a pasta `.github` não subir, crie o arquivo pelo **Add file › Create new file**, como no Passo 2.
3. Vá na aba **Actions › Gerar APK › Run workflow**. A primeira vez leva uns 5 a 8 minutos.
4. Quando ficar verde ✅, o link acima já funciona. Ele também aparece na página do repositório, em **Releases**.
5. Sempre que você mudar o app, o robô gera uma versão nova **no mesmo link**.

**Para quem for instalar:**
- Abra o link no celular Android, baixe e toque no arquivo.
- Na primeira vez, o Android pede **"Permitir desta fonte"**: é só autorizar.
- O Play Protect pode mostrar *"app não verificado"*. É normal para apps fora da loja: toque em **Instalar assim mesmo**. Isso deixa de acontecer quando o app for publicado no Google Play.
- **iPhone não instala APK.** Para iPhone, mande o link do site, que é instalado pelo Safari (veja o Passo 7).

No APK, o login é feito por **e-mail e senha**. O Google não permite o botão "Continuar com Google" dentro de apps instalados fora da loja desse jeito; no site ele continua funcionando.

---

## Como juntar o dinheiro (sem gastar nada)
1. **Pix e apoio mensal:** já estão na aba *Apoiar*.
2. **Amazon Associados** (associados.amazon.com.br): cadastro grátis. Cadastre o link do seu app, gere links de livros e produtos **oficiais/licenciados** e cole em `AFILIADOS`. A Amazon pede algumas vendas nos primeiros meses para manter a conta ativa.
3. **Google AdSense:** o AdSense costuma **recusar endereços `github.io`**, porque exige um domínio próprio. Por isso ele é a **primeira compra** com o dinheiro arrecadado: um domínio `.com.br` (registro.br, cerca de R$ 40/ano). Depois disso, peça a aprovação no AdSense, cole o código nos dois lugares marcados no `index.html` e mude `ANUNCIOS_ATIVOS` para `true` no `config.js`.

**Ordem sugerida de gastos, só com o que o app render:**
1. Domínio `.com.br`, para liberar o AdSense.
2. Conta do Google Play (US$ 25, pagos uma vez), para publicar na loja como app Android.
3. Conta Apple Developer (US$ 99/ano), só quando a renda cobrir.

---

## Regras para não ter problema com direitos autorais
- Nada de "Harry Potter", "Hogwarts" ou "Wizarding World" no **nome**, no **ícone** ou no **endereço** do app.
- Nada de brasões, logotipo oficial, Pomo de Ouro ou fotos oficiais. O app usa uma identidade própria (pena dourada).
- As notícias mostram **só título, fonte e link**. O texto fica no site original, e o script já funciona assim.
- Mantenha sempre o aviso: *"App de fãs, não oficial. Sem vínculo com Warner Bros., HBO ou a autora."*
- Venda só produtos **licenciados**, como afiliado. Nunca fabrique produtos com personagens.

## Arquivos
```
index.html            telas (login + app)
styles.css            cores e visual
app.js                funcionamento (login, notícias, salvos, apoio)
config.js             ← SUAS configurações (Firebase, Pix, afiliados, anúncios)
sw.js                 faz funcionar offline
manifest.webmanifest  nome e ícone do app instalado
privacidade.html      política de privacidade (obrigatória para login e anúncios)
data/noticias.json    notícias (atualizado sozinho pelo robô)
scripts/atualizar_noticias.py   robô que busca as notícias
.github/workflows/noticias.yml  agenda o robô de hora em hora
icons/                ícones
```
