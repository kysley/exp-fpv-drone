import { useRef, useEffect, useState, Fragment } from "react";
import { RigidBody, RigidBodyApi, vec3 } from "@react-three/rapier";
import { useFrame, useThree } from "@react-three/fiber";
import { useGameStore } from "../store/gameStore";
import { Quaternion, Vector3, Euler, MathUtils } from "three";
import { DroneModel } from "./DroneModel";

// Physical constants
const DRONE_MASS = 0.5;
const MAX_THRUST_PER_MOTOR = 0.125; // Each motor can provide 1/4 of total thrust
const MOTOR_POSITIONS = [
	{ x: 0.33, y: 0.15, z: 0.33 }, // Front Right
	{ x: -0.33, y: 0.15, z: 0.33 }, // Front Left
	{ x: -0.33, y: 0.15, z: -0.33 }, // Rear Left
	{ x: 0.33, y: 0.15, z: -0.33 }, // Rear Right
];

// Define motor rotation directions: 1 = clockwise, -1 = counterclockwise
const MOTOR_ROTATION_DIR = [1, -1, 1, -1]; // FR, FL, RL, RR

// Motor dynamic response - reduced for more direct control
const MOTOR_RESPONSE_RATE = 0.25;

// Control sensitivity adjustments
const CONTROL_SCALING = {
	pitch: 0.01, // Scale down pitch effect
	roll: 0.01, // Scale down roll effect
	yaw: 0.1, // Scale down yaw effect
};

const TORQUE_MULTIPLIER = {
	pitch: 0.003, // Pitch torque multiplier
	roll: 0.003, // Roll torque multiplier
	yaw: 0.002, // Yaw torque multiplier
};

const DRAG_COEFFICIENT = 0.002; // Air resistance coefficient
const ANGULAR_DAMPING = {
	acro: 0.5,
	angle: 0.8, // Increased for more stability in angle mode
};

// PID Controller constants - adjusted for better stabilization
const PID = {
	P: 0.15, // Increased for stronger corrective response
	I: 0.002, // Slightly increased to better counter persistent errors
	D: 0.015, // Increased for better dampening
};

// Ground effect parameters
const GROUND_EFFECT_THRESHOLD = 1.0; // Distance where ground effect starts
const GROUND_EFFECT_STRENGTH = 0.2; // Multiplier for ground effect

// Gamepad constants
const GAMEPAD_DEADZONE = 0.1;
const GAMEPAD_MAPPING = {
	LEFT_STICK_X: 0, // Yaw
	LEFT_STICK_Y: 1, // Throttle
	RIGHT_STICK_X: 2, // Roll
	RIGHT_STICK_Y: 3, // Pitch
	RIGHT_TRIGGER: 7, // Boost
	A_BUTTON: 0, // Toggle view
	B_BUTTON: 1, // Toggle flight mode
};

export function Drone() {
	const rigidBody = useRef<RigidBodyApi>(null);
	const { camera } = useThree();
	const {
		setVelocity,
		setPosition,
		setRotation,
		throttleLevel,
		setThrottleLevel,
		toggleView,
		flightMode,
		toggleFlightMode,
	} = useGameStore();

	// Gamepad reference
	const gamepadRef = useRef<Gamepad | null>(null);
	// Previous button states for edge detection
	const prevButtonStates = useRef<boolean[]>([]);

	// Error integration for PID controller
	const pitchIntegral = useRef(0);
	const rollIntegral = useRef(0);
	const lastPitchError = useRef(0);
	const lastRollError = useRef(0);

	// Motor state references
	const motorSpeeds = useRef([0, 0, 0, 0]); // Current speed of each motor
	const targetMotorSpeeds = useRef([0, 0, 0, 0]); // Target speed of each motor

	// Camera position and target calculation
	const currentPosition = useRef(new Vector3(0, 10, -10));
	const currentLookAt = useRef(new Vector3(0, 0, 0));

	const calculateIdealOffset = (position: Vector3, rotation: Quaternion) => {
		// Position the camera behind and above the drone
		const idealOffset = new Vector3(0, 1.5, -4);
		idealOffset.applyQuaternion(rotation);
		idealOffset.add(position);
		return idealOffset;
	};

	const calculateIdealLookat = (position: Vector3, rotation: Quaternion) => {
		// Look slightly ahead of the drone
		const idealLookat = new Vector3(0, 0, 10);
		idealLookat.applyQuaternion({
			x: rotation.x,
			y: rotation.y,
			z: 0, // don't apply roll rotation to the camera
			w: rotation.w,
		});
		idealLookat.add(position);
		return idealLookat;
	};

	const updateCameraTarget = (
		position: Vector3,
		rotation: Quaternion,
		delta: number,
	) => {
		const idealOffset = calculateIdealOffset(position, rotation);
		const idealLookat = calculateIdealLookat(position, rotation);

		// Smooth camera movement - adjust the dampening factor as needed
		const t = 1.0 - Math.pow(0.0001, delta);

		currentPosition.current.lerp(idealOffset, t);
		currentLookAt.current.lerp(idealLookat, t);

		// Update camera position and look direction
		camera.position.copy(currentPosition.current);
		camera.lookAt(currentLookAt.current);
	};

	useEffect(() => {
		// Initialize gamepad detection
		const handleGamepadConnected = (e: GamepadEvent) => {
			console.log(`Gamepad connected: ${e.gamepad.id}`);
			gamepadRef.current = e.gamepad;
		};

		const handleGamepadDisconnected = (e: GamepadEvent) => {
			console.log(`Gamepad disconnected: ${e.gamepad.id}`);
			if (gamepadRef.current && gamepadRef.current.index === e.gamepad.index) {
				gamepadRef.current = null;
			}
		};

		window.addEventListener("gamepadconnected", handleGamepadConnected);
		window.addEventListener("gamepaddisconnected", handleGamepadDisconnected);

		return () => {
			window.removeEventListener("gamepadconnected", handleGamepadConnected);
			window.removeEventListener(
				"gamepaddisconnected",
				handleGamepadDisconnected,
			);
		};
	}, []);

	useFrame((_, delta) => {
		if (!rigidBody.current) return;

		// Update gamepad reference
		if (navigator.getGamepads) {
			const gamepads = navigator.getGamepads();
			if (gamepads[0]) {
				gamepadRef.current = gamepads[0];
			}
		}

		// Default control inputs
		let controlInputs = {
			throttleChange: 0,
			yaw: 0,
			pitch: 0,
			roll: 0,
			boost: false,
		};

		if (gamepadRef.current) {
			const gamepad = gamepadRef.current;

			// Process analog inputs with deadzone
			const applyDeadzone = (value: number) =>
				Math.abs(value) > GAMEPAD_DEADZONE ? value : 0;

			// Safely get axis values with fallbacks to prevent NaN
			const getAxisValue = (index: number): number => {
				if (
					gamepad?.axes &&
					typeof gamepad.axes[index] === "number" &&
					!Number.isNaN(gamepad.axes[index])
				) {
					return gamepad.axes[index];
				}
				return 0; // Default to 0 if axis doesn't exist or is invalid
			};

			// Left stick (throttle and yaw)
			const leftX = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.LEFT_STICK_X));
			const leftY = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.LEFT_STICK_Y));

			// Right stick (roll and pitch)
			const rightX = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.RIGHT_STICK_X));
			const rightY = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.RIGHT_STICK_Y));

			// Map analog inputs to control values
			controlInputs.yaw = leftX; // Left stick X: left/right = yaw left/right
			controlInputs.throttleChange = -leftY * 0.001; // Left stick Y: up/down = throttle up/down
			controlInputs.roll = -rightX; // Right stick X: left/right = roll left/right
			controlInputs.pitch = rightY; // Right stick Y: down = pitch down, up = pitch up

			// Boost with right trigger
			if (gamepad.buttons?.[GAMEPAD_MAPPING.RIGHT_TRIGGER]) {
				controlInputs.boost =
					gamepad.buttons[GAMEPAD_MAPPING.RIGHT_TRIGGER].pressed;
			}

			// Handle button presses for view and flight mode toggles
			if (gamepad.buttons) {
				// Using edge detection to prevent multiple toggles
				const buttonA = gamepad.buttons[GAMEPAD_MAPPING.A_BUTTON];
				const buttonB = gamepad.buttons[GAMEPAD_MAPPING.B_BUTTON];

				if (
					buttonA?.pressed &&
					!prevButtonStates.current[GAMEPAD_MAPPING.A_BUTTON]
				) {
					toggleView();
				}

				if (
					buttonB?.pressed &&
					!prevButtonStates.current[GAMEPAD_MAPPING.B_BUTTON]
				) {
					toggleFlightMode();
				}

				// Update button states for next frame
				prevButtonStates.current = Array.isArray(gamepad.buttons)
					? gamepad.buttons.map((b) => b?.pressed || false)
					: [];
			}
		}

		// Update throttle level based on gamepad input
		if (controlInputs.throttleChange !== 0) {
			let newThrottle = MathUtils.clamp(
				throttleLevel + controlInputs.throttleChange,
				0,
				1,
			);
			if (newThrottle !== throttleLevel) {
				setThrottleLevel(newThrottle);
			}
		}

		// Calculate effective throttle
		let effectiveThrottle = throttleLevel;

		// Apply boost if active
		if (controlInputs.boost) effectiveThrottle *= 1.3;

		// Calculate motor speeds based on control inputs
		calculateMotorSpeeds(effectiveThrottle, controlInputs);

		// Update motor speeds with response delay
		updateMotorDynamics(delta);

		// Get current state
		const worldPosition = rigidBody.current.translation();
		const worldRotation = rigidBody.current.rotation();
		const linearVelocity = rigidBody.current.linvel();
		const angularVelocity = rigidBody.current.angvel();

		// Create quaternion from current rotation
		const currentRotation = new Quaternion(
			worldRotation.x,
			worldRotation.y,
			worldRotation.z,
			worldRotation.w,
		);

		// Create position vector
		const position = new Vector3(
			worldPosition.x,
			worldPosition.y,
			worldPosition.z,
		);

		// Update camera position and target
		updateCameraTarget(position, currentRotation, delta);

		// Extract euler angles
		const euler = new Euler().setFromQuaternion(currentRotation, "XYZ");

		// Apply thrust from individual motors
		applyMotorThrusts(currentRotation, worldPosition.y);

		// Apply stability control in angle mode
		if (flightMode === "angle") {
			applyStabilization(euler, angularVelocity, delta);
		}

		// Apply drag force
		applyDrag(linearVelocity);

		// Update state for UI and camera
		updateGameState(worldPosition, linearVelocity, euler);

		// Set angle-appropriate angular damping
		rigidBody.current.setAngularDamping(
			flightMode === "angle" ? ANGULAR_DAMPING.angle : ANGULAR_DAMPING.acro,
		);
	});

	const calculateMotorSpeeds = (
		throttle: number,
		controls: { yaw: number; pitch: number; roll: number },
	) => {
		// Scale control inputs to have less dramatic effect
		// Inverse controls for mode 2 (3?) flight controls. This makes the stick direction behave naturally
		const pitch = -controls.pitch * CONTROL_SCALING.pitch;
		const roll = -controls.roll * CONTROL_SCALING.roll;

		// Keep original yaw direction but scale strength
		// Left stick moves left = negative yaw = counter-clockwise rotation
		// Left stick moves right = positive yaw = clockwise rotation
		const yaw = controls.yaw * CONTROL_SCALING.yaw;

		// Base thrust from throttle
		const baseThrust = throttle;

		// Initial motor mix calculation
		let motorMix = [
			baseThrust - pitch + roll - yaw, // FR: subtract yaw to match left stick
			baseThrust - pitch - roll + yaw, // FL: add yaw to match left stick
			baseThrust + pitch - roll - yaw, // RL: subtract yaw to match left stick
			baseThrust + pitch + roll + yaw, // RR: add yaw to match left stick
		];

		// Always normalize to maintain requested thrust regardless of inputs
		const currentTotalThrust = motorMix.reduce((sum, speed) => sum + speed, 0);
		const targetTotalThrust = baseThrust * 4; // 4 motors at baseThrust each

		// Normalize to maintain consistent thrust
		if (Math.abs(currentTotalThrust - targetTotalThrust) > 0.0001) {
			const scaleFactor = targetTotalThrust / currentTotalThrust;
			motorMix = motorMix.map((speed) => speed * scaleFactor);
		}

		// Assign to target speeds
		targetMotorSpeeds.current = motorMix;

		// Clamp motor speeds between 0 and 1
		targetMotorSpeeds.current = targetMotorSpeeds.current.map((s) =>
			MathUtils.clamp(s, 0, 1),
		);
	};

	const updateMotorDynamics = (delta: number) => {
		// Update each motor's current speed based on target and response rate
		for (let i = 0; i < 4; i++) {
			const diff = targetMotorSpeeds.current[i] - motorSpeeds.current[i];
			motorSpeeds.current[i] += diff * MOTOR_RESPONSE_RATE * (60 * delta); // Scale by delta time
		}
	};

	const applyMotorThrusts = (rotation: Quaternion, height: number) => {
		if (!rigidBody.current) return;

		// Direction vector pointing up in drone's local space
		const localUp = new Vector3(0, 1, 0);

		// Transform to get the up vector in world space
		localUp.applyQuaternion(rotation);

		// Apply ground effect multiplier if near ground
		let groundEffectMultiplier = 1.0;
		if (height < GROUND_EFFECT_THRESHOLD) {
			groundEffectMultiplier =
				1.0 + GROUND_EFFECT_STRENGTH * (1.0 - height / GROUND_EFFECT_THRESHOLD);
		}

		// Calculate total yaw torque
		let yawTorque = 0;

		// Apply thrust from each motor individually
		for (let i = 0; i < 4; i++) {
			// Get the motor's local position
			const motorPos = MOTOR_POSITIONS[i];

			// Calculate motor thrust with scaling
			const motorThrust =
				motorSpeeds.current[i] * MAX_THRUST_PER_MOTOR * groundEffectMultiplier;

			// Create local position vector for this motor with corrected Y position
			// Y should be 0 to ensure motors are on the same plane
			const localPos = new Vector3(motorPos.x, motorPos.y, motorPos.z);

			// Get world position by applying current rotation
			const worldPos = localPos.clone().applyQuaternion(rotation);

			// Calculate force point - convert from local to world coordinates
			// We need to add the world position to get the absolute point
			const worldPosition = rigidBody.current.translation();
			const forcePoint = {
				x: worldPosition.x + worldPos.x,
				y: worldPosition.y + worldPos.y,
				z: worldPosition.z + worldPos.z,
			};

			// Apply thrust force in world up direction
			const thrustForce = {
				x: localUp.x * motorThrust,
				y: localUp.y * motorThrust,
				z: localUp.z * motorThrust,
			};

			// Apply force at the motor position
			rigidBody.current.applyImpulseAtPoint(
				vec3(thrustForce),
				vec3(forcePoint),
				true,
			);

			// Accumulate yaw torque from this motor
			// Motor rotation direction determines if it contributes positive or negative yaw
			yawTorque +=
				motorSpeeds.current[i] * MOTOR_ROTATION_DIR[i] * TORQUE_MULTIPLIER.yaw;
		}

		// Apply the yaw torque to the drone around its local Y axis
		if (Math.abs(yawTorque) > 0.0001) {
			const localYawTorque = new Vector3(0, yawTorque, 0);
			// Transform to world coordinates
			localYawTorque.applyQuaternion(rotation);
			rigidBody.current.applyTorqueImpulse(vec3(localYawTorque));
		}
	};

	const applyStabilization = (
		euler: Euler,
		angularVelocity: any,
		delta: number,
	) => {
		if (!rigidBody.current) return;

		// Target is level flight (0 pitch and roll)
		const pitchError = -euler.x;
		const rollError = -euler.z;

		// PID calculation for pitch
		pitchIntegral.current += pitchError * delta;
		const pitchDerivative = (pitchError - lastPitchError.current) / delta;
		lastPitchError.current = pitchError;

		// PID calculation for roll
		rollIntegral.current += rollError * delta;
		const rollDerivative = (rollError - lastRollError.current) / delta;
		lastRollError.current = rollError;

		// Calculate stabilization torques
		const stabilizeTorque = {
			x:
				PID.P * pitchError +
				PID.I * pitchIntegral.current +
				PID.D * pitchDerivative,
			y: 0, // We don't auto-stabilize yaw
			z:
				PID.P * rollError +
				PID.I * rollIntegral.current +
				PID.D * rollDerivative,
		};

		// Apply stabilization torque
		rigidBody.current.applyTorqueImpulse(vec3(stabilizeTorque));
	};

	const applyDrag = (velocity: any) => {
		if (!rigidBody.current) return;

		const dragForce = {
			x: -velocity.x * DRAG_COEFFICIENT,
			y: -velocity.y * DRAG_COEFFICIENT,
			z: -velocity.z * DRAG_COEFFICIENT,
		};

		rigidBody.current.applyImpulse(vec3(dragForce), true);
	};

	const updateGameState = (position: any, velocity: any, euler: Euler) => {
		setVelocity({
			x: velocity.x,
			y: velocity.y,
			z: velocity.z,
		});

		setPosition({
			x: position.x,
			y: position.y,
			z: position.z,
		});

		setRotation({
			x: euler.x,
			y: euler.y,
			z: euler.z,
		});
	};

	return (
		<Fragment>
			<RigidBody
				ref={rigidBody}
				mass={DRONE_MASS}
				type="dynamic"
				enabledRotations={[true, true, true]}
				position={[0, 5, 0]}
				colliders="cuboid"
			>
				<DroneModel />
				{/* <mesh position={new Vector3(...Object.values(MOTOR_POSITIONS[0]))}>
					<boxGeometry args={[0.2, 0.2, 0.2]} />
					<meshStandardMaterial color="red" />
				</mesh>
				<mesh position={new Vector3(...Object.values(MOTOR_POSITIONS[1]))}>
					<boxGeometry args={[0.2, 0.2, 0.2]} />
					<meshStandardMaterial color="red" />
				</mesh>
				<mesh position={new Vector3(...Object.values(MOTOR_POSITIONS[2]))}>
					<boxGeometry args={[0.2, 0.2, 0.2]} />
					<meshStandardMaterial color="red" />
				</mesh>
				<mesh position={new Vector3(...Object.values(MOTOR_POSITIONS[3]))}>
					<boxGeometry args={[0.2, 0.2, 0.2]} />
					<meshStandardMaterial color="red" />
				</mesh> */}
			</RigidBody>
		</Fragment>
	);
}
