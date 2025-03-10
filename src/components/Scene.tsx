import { OrbitControls, Grid, Environment } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { RigidBody } from '@react-three/rapier';
import { Player } from './Player';

export function Scene() {
  const { camera } = useThree();

  useEffect(() => {
    // Set initial camera position
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} castShadow />
      
      {/* Environment and helpers */}
      <Environment preset="sunset" />
      <OrbitControls makeDefault />

      {/* Player */}
      <Player />

      {/* Ground plane with physics */}
      <RigidBody 
        type="fixed" 
        position={[0, 0, 0]}
        restitution={0.2} // Slight bounce
        friction={1} // High friction
      >
        <mesh
          rotation-x={-Math.PI / 2}
          receiveShadow
        >
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial 
            color="#202020"
            roughness={0.8}
            metalness={0.2}
            transparent
            opacity={0.6}
          />
        </mesh>
      </RigidBody>
    </>
  );
}