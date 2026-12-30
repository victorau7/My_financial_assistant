# Meu Financeiro

Controle pessoal de contas a pagar e receber (HTML + JS puro, sem build).

Recursos: registro rápido por texto e voz, **leitura de QR code de cupom fiscal** (NFC-e/SAT, pela câmera, foto ou link/chave), contas e cartões, agenda de
vencimentos, metas, **compras futuras** com reserva dividida entre os meses
escolhidos, **relatórios** do mês / últimos 3 meses / ano todo (com exportação
CSV), simulador "Posso comprar isso?" e **modo escuro** (claro, escuro ou automático pelo aparelho; o escuro é o padrão) e **novo visual** em azul-petróleo com cartões de vidro, brilho verde-azulado, saudação na tela inicial e blocos coloridos de gastos por categoria.
Publicado em https://financial-assistant-delta.vercel.app/

## Estrutura

```
├── index.html            ← aplicativo (telas, regras e estilos)
├── extras.js             ← registro rápido por texto/voz, simulador "Posso comprar?", notificações
├── sw.js                 ← service worker (offline + avisos)
├── manifest.webmanifest  ← instalação no celular (PWA)
├── icon-180.png · icon-192.png · icon-512.png
└── vercel.json
```

## Publicar uma atualização

A Vercel publica automaticamente a cada `git push` na branch `main`.
Sem terminal: no GitHub, abra o arquivo alterado, clique no lápis (Edit),
cole o conteúdo novo e confirme com **Commit changes**.

> Ao alterar `index.html` ou `extras.js`, aumente a versão do cache em
> `sw.js` (ex.: `mf-v7` → `mf-v8`) para quem já instalou o app receber a
> atualização.

## Rodar localmente

Abra `index.html` no navegador ou sirva a pasta:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Observações

- Os dados ficam no `localStorage` de cada aparelho e domínio. Celular e
  computador **não sincronizam**, e trocar o endereço do site começa com
  dados vazios. Use Ajustes › Exportar backup regularmente — o arquivo de
  backup **não é criptografado**.
- Sem servidor não há aviso garantido com o app fechado; use também o
  botão **◷ Lembrete** (calendário).
- Microfone do Registro rápido: funciona em Chrome e Safari e pede
  permissão na primeira vez.
