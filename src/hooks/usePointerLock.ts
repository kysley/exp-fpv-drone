import { useEffect, useState } from 'react';

export function usePointerLock() {
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    const handleLockChange = () => {
      setIsLocked(document.pointerLockElement !== null);
    };

    const handleClick = () => {
      if (!isLocked) {
        document.body.requestPointerLock();
      }
    };

    document.addEventListener('pointerlockchange', handleLockChange);
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('pointerlockchange', handleLockChange);
      document.removeEventListener('click', handleClick);
    };
  }, [isLocked]);

  return isLocked;
}