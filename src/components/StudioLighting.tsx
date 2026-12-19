import React from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { useStudioStore } from '../store/useStudioStore';

export const StudioLighting: React.FC = () => {
  const lighting = useStudioStore((s) => s.lighting);
  const ledOn = useStudioStore((s) => s.toggles.led);

  const preset =
    lighting === 'day'
      ? {
          bg: '#11151d',
          sunPos: [9, 13, 7] as [number, number, number],
          sunColor: '#fff6e8',
          sunIntensity: 2.35,
          hemiSky: '#dce9ff',
          hemiGround: '#594b3e',
          hemiIntensity: 0.65,
          envIntensity: 0.72,
          interiorIntensity: ledOn ? 1.1 : 0.3,
        }
      : lighting === 'sunset'
      ? {
          bg: '#161217',
          sunPos: [-11, 5.2, -7] as [number, number, number],
          sunColor: '#ffae66',
          sunIntensity: 2.7,
          hemiSky: '#f5b895',
          hemiGround: '#3b2c25',
          hemiIntensity: 0.45,
          envIntensity: 0.52,
          interiorIntensity: ledOn ? 2.4 : 0.6,
        }
      : {
          bg: '#080a0f',
          sunPos: [7, 10, -8] as [number, number, number],
          sunColor: '#6d8fd1',
          sunIntensity: 0.6,
          hemiSky: '#2c3d5e',
          hemiGround: '#1a1612',
          hemiIntensity: 0.28,
          envIntensity: 0.28,
          interiorIntensity: ledOn ? 3.8 : 0.9,
        };

  return (
    <>
      <color attach="background" args={[preset.bg]} />

      {/* Studio Procedural IBL Softboxes — Zero external HDRI network latency */}
      <Environment resolution={256} frames={1} environmentIntensity={preset.envIntensity}>
        {/* Main overhead diffused ArchViz softbox */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#fffaf2"
          scale={[14, 10, 1]}
          position={[0, 10, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Warm key window light from Balcony side (-Z) */}
        <Lightformer
          form="rect"
          intensity={lighting === 'sunset' ? 4.2 : 2.6}
          color={lighting === 'sunset' ? '#ffb06b' : '#fff1db'}
          scale={[10, 5, 1]}
          position={[2, 4, -10]}
          rotation={[0, 0, 0]}
        />
        {/* Cool architectural sky fill */}
        <Lightformer
          form="ring"
          intensity={1.3}
          color="#b9d4ff"
          scale={8}
          position={[-10, 6, 8]}
          rotation={[0, Math.PI / 4, 0]}
        />
        {/* Subtle warm floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#cbb193"
          scale={[12, 12, 1]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />

      {/* Primary Sun / Key Light with crisp 2048x2048 PCFSoft Shadows */}
      <directionalLight
        castShadow
        position={preset.sunPos}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-7.5}
        shadow-camera-right={7.5}
        shadow-camera-top={7.5}
        shadow-camera-bottom={-7.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Warm Interior Practical Lights (3000K) */}
      <pointLight
        position={[1.9, 2.25, 0.4]}
        color="#ffdcb3"
        intensity={preset.interiorIntensity}
        distance={6.5}
        decay={2}
      />
      <pointLight
        position={[-2.9, 2.2, 1.4]}
        color="#ffdfb8"
        intensity={preset.interiorIntensity * 0.85}
        distance={5.5}
        decay={2}
      />
      <pointLight
        position={[-0.9, 2.2, -1.5]}
        color="#ffe6c7"
        intensity={preset.interiorIntensity * 0.75}
        distance={5.0}
        decay={2}
      />
      <pointLight
        position={[3.5, 2.15, -0.4]}
        color="#fff0dc"
        intensity={preset.interiorIntensity * 0.85}
        distance={4.8}
        decay={2}
      />
      <pointLight
        position={[-0.3, 2.15, 1.75]}
        color="#fff3e3"
        intensity={preset.interiorIntensity * 0.65}
        distance={4.0}
        decay={2}
      />

      {/* Grounding Contact Shadows beneath architectural plinth */}
      <ContactShadows
        position={[0, -0.17, 0]}
        opacity={lighting === 'night' ? 0.65 : 0.45}
        scale={16}
        blur={2.1}
        far={4.5}
        resolution={512}
        color="#05070a"
      />
    </>
  );
};
