import { useRef, useEffect } from 'react';
import { RigidBody, RigidBodyApi, vec3 } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import { useKeyboardControls } from '../hooks/useKeyboardControls';
import { Quaternion, Vector3, Euler } from 'three';

// Physics constants tuned for smoother movement
const PLAYER_MASS = 100; // Increased mass for more stability
const BASE_THRUST_FORCE = 1500; // Increased force to compensate for mass
const BASE_MOVEMENT_FORCE = 500; // Increased for smoother movement
const DRAG_COEFFICIENT = 0.2; // Increased air resistance
const MAX_VELOCITY = 25; // Slightly reduced max velocity
const ROLL_FORCE = 3; // Reduced roll force
const BOOST_MULTIPLIER = 1.5; // Reduced boost multiplier

export function Player() {
  const rigidBody = useRef<RigidBodyApi>(null);
  const { 
    setVelocity, 
    setPosition, 
    rotation,
    thrustPower,
    setThrustPower,
    toggleView
  } = useGameStore();
  
  const { 
    forward, 
    backward, 
    left, 
    right, 
    jump,
    rollLeft,
    rollRight,
    boost,
    toggleView: toggleViewPressed
  } = useKeyboardControls();

  useEffect(() => {
    if (toggleViewPressed) {
      toggleView();
    }
  }, [toggleViewPressed, toggleView]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const delta = -e.deltaY * 0.001;
      setThrustPower(thrustPower + delta);
    };

    window.addEventListener('wheel', handleWheel);
    return () => window.removeEventListener('wheel', handleWheel);
  }, [thrustPower, setThrustPower]);

  useFrame((state, delta) => {
    if (!rigidBody.current) return;

    const impulse = { x: 0, y: 0, z: 0 };
    const linvel = rigidBody.current.linvel();
    
    const playerRotation = new Quaternion().setFromEuler(
      new Euler(rotation.x, rotation.y, rotation.z, 'YXZ')
    );

    const moveDirection = new Vector3();
    
    if (forward) moveDirection.z -= 1;
    if (backward) moveDirection.z += 1;
    if (left) moveDirection.x -= 1;
    if (right) moveDirection.x += 1;

    if (moveDirection.length() > 0) {
      moveDirection.normalize();
      moveDirection.applyQuaternion(playerRotation);
      
      const force = BASE_MOVEMENT_FORCE * (boost ? BOOST_MULTIPLIER : 1);
      // Apply smoother force application
      impulse.x = moveDirection.x * force * delta * 0.8; // Reduced multiplier
      impulse.z = moveDirection.z * force * delta * 0.8;
    }

    if (jump) {
      const thrustForce = BASE_THRUST_FORCE * thrustPower * (boost ? BOOST_MULTIPLIER : 1);
      impulse.y = thrustForce * delta * 0.8; // Reduced multiplier
    }

    if (rollLeft || rollRight) {
      const rollTorque = ROLL_FORCE * (rollLeft ? -0.01 : 0.01);
      rigidBody.current.applyTorqueImpulse(vec3({ x: 0, y: 0, z: rollTorque }));
    }

    rigidBody.current.applyImpulse(vec3(impulse), true);

    const dragForce = {
      x: -linvel.x * DRAG_COEFFICIENT,
      y: -linvel.y * DRAG_COEFFICIENT,
      z: -linvel.z * DRAG_COEFFICIENT
    };
    rigidBody.current.applyImpulse(vec3(dragForce), true);

    const currentVel = rigidBody.current.linvel();
    const speed = Math.sqrt(
      currentVel.x * currentVel.x + 
      currentVel.y * currentVel.y + 
      currentVel.z * currentVel.z
    );
    
    if (speed > MAX_VELOCITY) {
      const scale = MAX_VELOCITY / speed;
      rigidBody.current.setLinvel(vec3({
        x: currentVel.x * scale,
        y: currentVel.y * scale,
        z: currentVel.z * scale
      }));
    }

    setVelocity({
      x: currentVel.x,
      y: currentVel.y,
      z: currentVel.z
    });
    
    const position = rigidBody.current.translation();
    setPosition({
      x: position.x,
      y: position.y,
      z: position.z
    });
  });

  return (
    <RigidBody
      ref={rigidBody}
      mass={PLAYER_MASS}
      type="dynamic"
      enabledRotations={[true, true, true]}
      linearDamping={0.2} // Increased damping
      angularDamping={0.8} // Increased angular damping
      position={[0, 5, 0]}
    >
      <group>
        <mesh castShadow>
          <boxGeometry args={[1, 1.5, 1]} />
          <meshStandardMaterial color="#ff4444" transparent opacity={0.5} />
        </mesh>
        
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshStandardMaterial color="#44ff44" />
        </mesh>
      </group>
    </RigidBody>
  );
}