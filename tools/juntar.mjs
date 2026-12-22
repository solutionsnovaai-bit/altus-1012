// troca a malha "detalhes" do arquivo principal pela versao com luz por vertice. uso: node juntar.mjs principal.glb det.glb saida.glb
import { NodeIO } from '@gltf-transform/core';
import { mergeDocuments, prune, unpartition } from '@gltf-transform/functions';
const [a, b, c] = process.argv.slice(2); const io = new NodeIO(); const d = await io.read(a), e = await io.read(b);
d.getRoot().listNodes().filter((n) => n.getName() === 'detalhes').forEach((n) => n.dispose());
mergeDocuments(d, e); const [s, t] = d.getRoot().listScenes(); t.listChildren().forEach((n) => { t.removeChild(n); s.addChild(n); }); t.dispose();
await d.transform(prune({ keepAttributes: true, keepLeaves: true }), unpartition()); await io.write(c, d);
