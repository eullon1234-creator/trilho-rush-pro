# Trilho Rush Pro — WebGL 3D (v3.0)

Endless runner 3D no estilo Subway Surfers feito com **Three.js (WebGL)**, focado em celular (**100% gestos de arrastar na tela** + duplo toque para Prancha, e teclado no PC) e empacotado em um único [`index.html`](index.html) offline (sem CDN externa).

## Jogar agora
- **GitHub Pages:** [https://eullon1234-creator.github.io/trilho-rush-pro/?v=3.0](https://eullon1234-creator.github.io/trilho-rush-pro/?v=3.0)

## Controles
- **Celular / Touch:** arraste **← → ↑ ↓** na tela (**1 faixa por gesto**, nunca pula duas!) • **2× toque** = Prancha
- **Desktop / Teclado:** `← → ↑ ↓` ou `WASD` • `Espaço` = Pular • `E` / `Shift` = Prancha • `P` / `Esc` = Pausar • `M` = Som

## Recursos (v3.0)
- **3 Visuais desbloqueáveis** (*Luna Clássica*, *Bia Cyber*, *Kai Solar*) + **heroína refinada** com cabelo fosco sedoso, mochila urbana, tiara e animação fluida
- **Loja & Extra com 4 abas:** **Pranchas** (6 skins), **Visual** (personagens), **Melhorar** (upgrades Nv.0→Nv.5 para Imã, Super Tênis, Jetpack e Pontos 2x!) e **Metas** (8 conquistas com recompensas e chuva de confetes!)
- **Recompensa Diária** na tela inicial (`+50` até `+150` moedas por sequência de dias)
- **Novos obstáculos e padrões:** **Barreira Móvel** deslizante entre trilhos, **Corrente de Tetos em Zig-Zag** com arcos de moedas, e **Caixa Surpresa (`?`)** com prêmios aleatórios
- **Cenário urbano vivo:** **outdoors neon** nas fachadas, **viaduto/túnel metálico** periódico com efeito sonoro, **partículas flutuantes** (poeira dourada de dia / vaga-lumes neon à noite), horizonte dourado aberto e ciclo **Dia → Pôr do sol → Noite Neon**
- **Moedas com estrela gravada**, rastro luminoso de prancha/super tênis, onda de impacto no pouso rápido, **confetes** em recordes/missões/conquistas e **contagem animada** no Game Over
- **Missões ativas** (3 simultâneas), **Segunda Chance / Revive** (`50 ●`, 1× por corrida) e **opções na pausa** (Reduzir tremor e Gráficos `Auto / Alto / Leve`)
- **Performance mobile:** `InstancedMesh` para moedas, partículas, outdoors, nuvens, prédios e cenário, *distance shadow culling*, `THREE.Timer`, CCD contínuo em Z e recuperação de perda de contexto WebGL (`257` draw calls mobile / `235` desktop, `0` erros, `0` requisições externas)

## Desenvolvimento & Deploy
- Código fonte modular em `src/` (`main.js`, `world.js`, `characters.js`, `textures.js`, `audio.js`, `assets.js`), empacotado no `index.html` offline.
- Regras e skills de desenvolvimento de jogos em `AGENTS.md` e `.agents/skills/`.
- Deploy estático pronto para **GitHub Pages** e **Vercel** (`vercel.json` com `must-revalidate`).

