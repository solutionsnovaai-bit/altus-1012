import React from 'react';
import { EffectComposer, N8AO, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useStudioStore } from '../store/useStudioStore';

export const PostEffects: React.FC = () => {
  const renderQuality = useStudioStore((s) => s.renderQuality);

  if (renderQuality !== 'ultra') {
    return null;
  }

  return (
    <EffectComposer multisampling={4}>
      <N8AO
        aoRadius={0.52}
        intensity={1.7}
        distanceFalloff={0.85}
        color="#14110e"
        quality="medium"
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={1.08}
        intensity={0.44}
        radius={0.62}
      />
      <Vignette eskil={false} offset={0.34} darkness={0.26} />
      <ToneMapping mode={ToneMappingMode.AGX} />
    </EffectComposer>
  );
};
