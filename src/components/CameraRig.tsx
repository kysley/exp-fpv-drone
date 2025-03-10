import { useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { Vector3, Quaternion, Euler } from 'three';
import { useGameStore } from '../store/gameStore';
import { usePointerLock } from '../hooks/usePointerLock';

const SMOOTHING_FACTOR = 0.05; // Reduced for smoother camera movement
const FOLLOW_DISTANCE = 15;
const FOLLOW_HEIGHT = 5;
const FPV_HEIGHT = 0.8;

export function CameraRig() {
  const { camera } = useThree();
  const isLocked = usePointerLock();
  const { 
    position, 
    rotation,
    thirdPerson,
    setRotation,
    mouseMovement,
    setMouseMovement,
  } = useGameStore();

  const targetPosition = useRef(new Vector3());
  const targetRotation = useRef(new Quaternion());
  const euler = useRef(new Euler(0, 0, 0, 'YXZ'));
  const currentLookAt = useRef(new Vector3());

  useFrame((state, delta) => {
    if (thirdPerson) {
      // Calculate target position for third-person view
      targetPosition.current.set(
        position.x,
        position.y + FOLLOW_HEIGHT,
        position.z + FOLLOW_DISTANCE
      );

      // Smoothly update look-at position
      currentLookAt.current.lerp(
        new Vector3(position.x, position.y, position.z),
        SMOOTHING_FACTOR
      );
      
      // Look at the smoothed position
      camera.lookAt(currentLookAt.current);
      targetRotation.current.copy(camera.quaternion);
    } else {
      // FPV Camera Mode
      euler.current.y += mouseMovement.x;
      euler.current.x = Math.max(
        -Math.PI / 2,
        Math.min(Math.PI / 2, euler.current.x + mouseMovement.y)
      );

      targetPosition.current.set(
        position.x,
        position.y + FPV_HEIGHT,
        position.z
      );

      targetRotation.current.setFromEuler(new Euler(
        euler.current.x,
        euler.current.y,
        rotation.z,
        'YXZ'
      ));

      setRotation({
        x: euler.current.x,
        y: euler.current.y,
        z: rotation.z
      });
    }

    setMouseMovement({ x: 0, y: 0 });

    // Apply smoother camera movement with delta time
    camera.position.lerp(targetPosition.current, SMOOTHING_FACTOR * (60 * delta));
    camera.quaternion.slerp(targetRotation.current, SMOOTHING_FACTOR * (60 * delta));
  });

  return null;
}