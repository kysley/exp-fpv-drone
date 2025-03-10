import { useEffect, useState } from 'react';

interface KeyControls {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  boost: boolean;
  toggleView: boolean;
}

export function useKeyboardControls() {
  const [keys, setKeys] = useState<KeyControls>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    rollLeft: false,
    rollRight: false,
    boost: false,
    toggleView: false,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      const keyMap: { [key: string]: keyof KeyControls } = {
        'KeyW': 'forward',
        'KeyS': 'backward',
        'KeyA': 'left',
        'KeyD': 'right',
        'Space': 'jump',
        'KeyQ': 'rollLeft',
        'KeyE': 'rollRight',
        'ShiftLeft': 'boost',
        'KeyF': 'toggleView',
      };

      if (keyMap[e.code]) {
        setKeys(prev => ({ ...prev, [keyMap[e.code]]: true }));
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyMap: { [key: string]: keyof KeyControls } = {
        'KeyW': 'forward',
        'KeyS': 'backward',
        'KeyA': 'left',
        'KeyD': 'right',
        'Space': 'jump',
        'KeyQ': 'rollLeft',
        'KeyE': 'rollRight',
        'ShiftLeft': 'boost',
        'KeyF': 'toggleView',
      };

      if (keyMap[e.code]) {
        setKeys(prev => ({ ...prev, [keyMap[e.code]]: false }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return keys;
}