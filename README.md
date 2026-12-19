# Altus Vila Prudente 45 m² — Studio 3D ArchViz Pro

Configurador arquitetônico 3D interativo e Estúdio Fotorrealista construído para a planta de **45 m² (Final 12)** do **Altus Vila Prudente (Emccamp Residencial — São Paulo, SP)**.

## Stack de Engenharia (Nível AAA)
- **Vite 5 + React 18 + TypeScript**
- **Three.js r169 + React Three Fiber (`@react-three/fiber`) + Drei (`@react-three/drei`)**
- **Pipeline Pós-Processamento (`@react-three/postprocessing`)**:
  - **N8AO** (Screen-Space Ambient Occlusion de nível cinema)
  - **Selective HDR Bloom** nas fitas de LED 3000K embutidas (painel TV, cozinha e espelho do banheiro)
  - **AgX Tone Mapping** + **Vignette** sutil
- **Texturas PBR 1024×1024 Procedurais com Sobel Normal Maps**: Albedo + Tangent-Space Normal Map + Roughness Map gerados em tempo real para 12 revestimentos (porcelanatos, vinílicos, laminados, taco, deck e azulejinhos da área de serviço)
- **Materiais Físicos (`MeshPhysicalMaterial`)**: `transmission` e `ior` nos vidros da varanda e porta da cozinha, `sheen` nos tecidos bouclé/linho e `clearcoat` nos porcelanatos polidos e marcenaria
- **Motor de Física & Cotas Métricas ao Vivo**: Arraste e rotacione móveis (90°) com colisão AABB real contra **todas as paredes internas e externas + outros móveis**, imã de parede, snap de 10 cm e **cotas em centímetros (`cm`) ao vivo** na tela 3D
- **Estúdio Fotorrealista + Antes & Depois**: 6 renders V-Ray/Corona em alta resolução com comparador interativo da Entrega da Construtora vs. Decorados

## Como Rodar Localmente
```bash
npm install
npm run dev
```

## Deploy em 1 Clique (GitHub → Vercel)
1. Suba esta pasta para um repositório no GitHub.
2. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório.
3. Clique em **Deploy** (a Vercel detecta Vite automaticamente e já aplica `vercel.json`).
