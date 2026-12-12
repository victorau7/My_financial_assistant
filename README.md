# Meu Financeiro

Controle pessoal de contas a pagar e receber (HTML + JS puro, sem build).

## Estrutura final da pasta

```
meu-financeiro/
├── index.html            ← SEU arquivo (com os 3 ajustes do passo 1)
├── extras.js             ← linguagem natural, simulador, notificações
├── sw.js                 ← service worker (offline + avisos)
├── manifest.webmanifest  ← instalação no celular
├── icon-180.png · icon-192.png · icon-512.png
├── vercel.json
├── .gitignore
└── README.md
```

## 1. Coloque o seu index.html e faça 3 ajustes

Copie o seu arquivo para esta pasta com o nome exato `index.html` e edite:

1. Na função `cashChart`, troque
   `const offsets=[-3,-2,-1,1,2,3];` por `const offsets=[-2,-1,0,1,2,3];`
2. Logo acima da linha `window.__MF_TEST = {`, cole:
   ```js
   window.MF={get db(){return db;},ui,render,saveData,toast,money,rawMoney,parseMoney,todayISO,dateFromISO,addMonths,monthKey,isValidDate,isSettled,overdue,alerts,statusObj,shortDate,monthlyTotals,getCurrentBalance,getCardStats,nextCardDueDate,daysBetween,openEditor,safe,pad,moneyInput,populateAccounts,updateRepeatExtras,uid};
   ```
3. Antes de `</body>`, adicione:
   ```html
   <script src="extras.js"></script>
   ```

## 2. Enviar para o GitHub

Pelo site: crie um repositório vazio em github.com/new, clique em **uploading an existing file** e arraste TODO o conteúdo da pasta (inclusive `.gitignore` e `vercel.json`).

Pelo terminal:

```bash
cd meu-financeiro
git init
git add .
git commit -m "Meu Financeiro"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/meu-financeiro.git
git push -u origin main
```

## 3. Hospedar na Vercel

1. Entre em vercel.com com sua conta do GitHub.
2. **Add New… › Project** e importe o repositório.
3. Em **Framework Preset** deixe **Other**. Não preencha Build Command nem Output Directory.
4. Clique em **Deploy**. O endereço `https://seu-projeto.vercel.app` já vem com HTTPS, exigido para instalação e notificações.

Cada `git push` seguinte publica uma nova versão automaticamente.

## 4. Testar depois de publicar

- **Android (Chrome):** abra o endereço › menu ⋮ › Instalar aplicativo. Depois vá em Ajustes › Ativar notificações.
- **iPhone (Safari):** Compartilhar › Adicionar à Tela de Início, abra o app por lá e ative as notificações em Ajustes.
- Microfone do Registro rápido: funciona em Chrome e Safari e pede permissão na primeira vez.

## Observações

- Os dados ficam no `localStorage` de cada aparelho e domínio. Celular e computador **não sincronizam**, e trocar o endereço do site começa com dados vazios. Use Ajustes › Exportar backup.
- Sem servidor não há aviso garantido com o app fechado; use também o botão **◷ Lembrete** (calendário).
