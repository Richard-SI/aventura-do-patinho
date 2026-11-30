# 🐥 Aventura do Patinho

Jogo de labirinto infantil com **100 fases** em **10 mundos**, feito para jogar no celular
(Android e iPhone), tablet ou computador — instalável como app (PWA), **sem anúncios,
sem compras e sem internet** depois do primeiro carregamento.

## Como rodar

Requisitos: **Node.js 20+**.

```bash
npm install
npm run dev        # abre em http://localhost:5173 (e na rede local, para testar no celular)
```

Para jogar no celular durante o desenvolvimento, abra no celular o endereço "Network"
que o `npm run dev` mostra (celular e computador na mesma rede Wi‑Fi).

## Publicar

```bash
npm run build      # gera a pasta dist/ (estática)
npm run preview    # testa a versão final localmente
```

Envie a pasta `dist/` para qualquer hospedagem estática com **HTTPS** (necessário para
instalar o app e funcionar offline): GitHub Pages, Netlify, Vercel, Cloudflare Pages etc.
O projeto usa caminhos relativos (`base: './'`), então funciona também em subpastas.

### Instalar no celular
- **Android (Chrome):** abra o site → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
- **iPhone (Safari):** abra o site → botão Compartilhar → *Adicionar à Tela de Início*.

Depois de aberto uma vez, o jogo funciona sem internet.

## Testes

```bash
npm test           # 141 testes (Vitest): fases, regras, progresso, telas, controles
npm run build && npm run test:e2e   # celular emulado (Playwright): toca no D-pad, vence, salva, offline
npm run levels:report               # tabela com métricas das 100 fases
npm run levels:difficulty           # dificuldade média por mundo
```

O que é validado automaticamente:
- as 100 fases existem, são diferentes entre si e são determinísticas (mesma semente = mesmo mapa);
- **toda fase tem solução** (busca em largura sobre posição + chaves) e **nenhum estado trava** (o gelo nunca deixa o patinho preso);
- o patinho nunca atravessa paredes/água (verificado em todos os tiles de todas as fases);
- cada porta é obrigatória e sua chave existe e é alcançável; baús só abrem com a chave dourada;
- moedas, chaves e baús alcançáveis; bichinhos nunca bloqueiam a única passagem;
- dificuldade média crescente de mundo para mundo;
- desbloqueio em ordem, salvamento/restauração, dados corrompidos, armazenamento bloqueado;
- tamanhos de tela (320px até desktop, retrato e paisagem, 1x e 2x);
- controles touch (deslizar, botão segurável com vários dedos, joystick) e teclado.

## Como jogar

| Ação | Celular / tablet | Computador |
|---|---|---|
| Andar | Setas na tela (segure para continuar) ou joystick | Setas ou W A S D |
| Correr até a próxima curva | Deslizar o dedo na tela | — |
| Grasnar 🎺 | Botão QUACK! | Espaço |
| Dica 💡 | Lâmpada | H |
| Ver o mapa todo | Botão mapa | M |
| Reiniciar / Pausar | Botões no topo | R / Esc |

Estrelas: ⭐ chegar ao ninho · ⭐ pegar todas as moedas · ⭐ terminar dentro de um tempo
generoso. Não há limite de tempo obrigatório ("Sem pressa").

## Os 10 mundos

| Mundo | Fases | Novidade |
|---|---|---|
| 🌼 Jardim dos Patinhos | 1–10 | labirintos pequenos, poucos cruzamentos, tutorial |
| 🍄 Floresta Encantada | 11–20 | becos sem saída e caminhos alternativos |
| 💧 Lago Azul | 21–30 | ilhas, água e pontes |
| ⛰️ Montanhas Mágicas | 31–40 | muitas bifurcações |
| 🏰 Castelo dos Patinhos | 41–50 | chaves coloridas e portas |
| 🔮 Caverna Misteriosa | 51–60 | túneis mágicos e cogumelos que sobem e descem |
| 🏝️ Ilha dos Tesouros | 61–70 | até 3 portas, chave dourada e baús |
| ❄️ Floresta Congelada | 71–80 | gelo escorregadio, bonecos de neve, pinguins |
| ☁️ Reino das Nuvens | 81–90 | nuvens que aparecem e somem, pontes de arco-íris, abelhas |
| 🏆 O Grande Desafio | 91–100 | combinações de tudo; fase 100 em formato de patinho |

A última fase de cada mundo tem formato especial (coração, círculo, anel, losango, cruz,
estrela, nuvem, patinho). Ao concluir a fase 100: festa, créditos, **certificado com o nome
da criança** (salvável em PNG) e o Patinho Dourado.

## Arquitetura

```
src/
  assets/
    characters/duck.ts     patinho e chapéus em SVG (quadros de animação gerados por código)
    worlds/themes.ts       identidade visual e música de cada mundo
    sounds/                efeitos e música sintetizados (Web Audio, sem arquivos)
    ui/                    ícones e itens do labirinto em SVG
  game/
    mazes/                 RNG com semente, grade de tiles, gerador (Growing Tree / Recursive Backtracking), máscaras de formato
    levels/                parâmetros das 100 fases, montagem (início/saída, portas, chaves, túneis, gelo, obstáculos, moedas)
    systems/               regras de movimento PURAS, solucionador BFS, sessão de jogo, planejamento de tela
    entities/Duck.ts       animações: andar, piscar, dormir, esbarrar, comemorar, teletransportar
    render/                desenho do labirinto numa textura única (rápido em celulares)
    scenes/                Boot (texturas), Game (labirinto), Fx (clima e confetes)
  components/              telas em DOM: início, fases, jogo/HUD, controles, pausa, vitória, guarda-roupa, medalhas, ajuda, final
  hooks/                   deslizar, botão segurável, teclado, assinatura do progresso
  services/                áudio, loja (moedas do jogo), medalhas, PWA
  storage/                 localStorage com migração e fallback em memória
  styles/main.css          design system (projetado no Stitch: botões "de brinquedo", Fredoka)
```

Decisões importantes:
- **As mesmas regras** (`systems/rules.ts`) são usadas pelo jogo, pelo solucionador e pelos testes — o que os testes provam é o que a criança joga.
- Os mapas são gerados na hora a partir da semente de cada fase (rápido: ~1 ms por fase), então não há arquivos de mapa para baixar.
- Nenhuma imagem ou som externo: tudo é SVG/Web Audio original, o que deixa o carregamento rápido e 100% offline.
- O canvas é renderizado na resolução nativa da tela (nítido em retina) e o labirinto é desenhado uma única vez.

## Segurança para crianças
Sem anúncios, sem compras, sem contas, sem coleta de dados, sem links externos. As moedas
existem só dentro do jogo. "Apagar progresso" fica na área dos pais com uma continha de confirmação.
