import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Scene } from './components/Scene';
import { CameraRig } from './components/CameraRig';
import { Suspense } from 'react';

function App() {
  return (
    <div className="w-full h-screen">
      <Canvas
        shadows
        // camera={{ fov: 75, near: 0.1, far: 1000 }}
        gl={{ 
          antialias: true,
          toneMapping: 2, // ACESFilmicToneMapping
          outputColorSpace: 'srgb'
        }}
      >
        <Suspense fallback={null}>
          <Physics debug={false}>
            <Scene />
            <CameraRig />
          </Physics>
        </Suspense>
      </Canvas>
      
      {/* Instructions overlay */}
      <div className="fixed top-0 left-0 p-4 text-white text-sm bg-black bg-opacity-50">
        <h2 className="font-bold mb-2">Controls:</h2>
        <ul>
          <li>WASD - Move</li>
          <li>Space - Thrust</li>
          <li>Mouse - Look</li>
          <li>Q/E - Roll</li>
          <li>Shift - Boost</li>
          <li>Mouse Wheel - Adjust Thrust</li>
          <li>F - Toggle View</li>
          <li>Click to lock mouse</li>
        </ul>
      </div>
    </div>
  );
}

export default App;