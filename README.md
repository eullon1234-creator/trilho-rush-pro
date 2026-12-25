# Trilho Rush Pro — WebGL 3D (v2.7)

Endless runner 3D no estilo Subway Surfers feito com **Three.js (WebGL)**, focado em celular (**100% gestos de arrastar na tela** + duplo toque para Prancha, e teclado no PC) e empacotado em um único [`index.html`](index.html) offline (sem CDN externa).

## Jogar agora
- **GitHub Pages:** [https://eullon1234-creator.github.io/trilho-rush-pro/](https://eullon1234-creator.github.io/trilho-rush-pro/)

## Controles
- **Celular / Touch:** arraste **← → ↑ ↓** na tela (**1 faixa por gesto**, nunca pula duas!) • **2× toque** = Prancha
- **Desktop / Teclado:** `← → ↑ ↓` ou `WASD` • `Espaço` = Pular • `E` / `Shift` = Prancha • `P` / `Esc` = Pausar • `M` = Som

## Recursos (v2.7)
- Heroína 3D articulada (regata *"Fé, hoje e sempre."* curvada no tronco, cabelo contínuo animado em 3 segmentos, sombra de contato no chão e anel de invulnerabilidade/imã)
- Guarda 3D com lanterna e cachorrinho perseguidor
- Trens 3D otimizados (geometrias mescladas + pool), rampas amarelas, trens expressos com **chevron aéreo de alerta** e faixa laranja pulsante no trilho
- Cenário vivo com **fios catenários**, muros grafitados, prédios com janelas luminosas e ciclo **Dia → Pôr do sol → Noite Neon** (lâmpadas ficam ciano neon!)
- **Power-ups:** Imã (com aura 3D), Super Tênis, Jetpack, 2x e Prancha + bônus **`RASPÃO!`**, **combo de moedas** e **celebração de Novo Recorde**
- **Missões ativas** (3 simultâneas com recompensa em moedas), **Segunda Chance / Revive** (`50 ●`, 1× por corrida) e **Loja com 6 Pranchas** (*Ciano Neon, Verde Brasil, Chama Turbo, Roxa Galaxy, Ouro Real, Gelo Ártico*)
- **Opções na Pausa:** **Reduzir tremor** e **Gráficos (`Auto / Alto / Leve`)**
- **Áudio procedural** com compressor master, passos sincronizados, batida adaptativa à velocidade, som de aterrissagem e aviso de fim de poder
- **Performance mobile:** `InstancedMesh` para moedas, partículas e cenário, *distance shadow culling*, `THREE.Timer`, CCD contínuo em Z e recuperação de perda de contexto WebGL (`641 → 249` draw calls no celular)

## Desenvolvimento & Deploy
- Código fonte modular em `src/` (`main.js`, `world.js`, `characters.js`, `textures.js`, `audio.js`, `assets.js`), empacotado no `index.html` offline.
- Regras e skills de desenvolvimento de jogos em `AGENTS.md` e `.agents/skills/`.
- Deploy estático pronto para **GitHub Pages** e **Vercel** (`vercel.json` com `must-revalidate`).
