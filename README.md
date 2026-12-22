# Altus 1012

Maquete 3D interativa de um apartamento de 45 m², feita sobre a planta oficial. Dá para trocar piso e cor, arrastar e girar móveis com as medidas na tela e mandar o layout por link.

- **App:** Vite, React, Three.js (React Three Fiber) e Zustand.
- **3D:** `tools/build_apto.py` e `tools/moveis.py` modelam tudo no Blender e calculam a luz no Cycles. `tools/texturas.py` prepara os materiais e `tools/empacotar.sh` gera os arquivos leves de `public/luz`.

```bash
npm install
npm run dev
```

As medidas foram tiradas da planta comercial em escala. Confira no local antes de comprar móvel sob medida.
