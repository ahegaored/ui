import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

type BlurContextValue = {
  blurred: boolean;
  toggleBlur: () => void;
};

const BlurContext = createContext<BlurContextValue | null>(null);

export const MEDIA_BLUR_CLASS = 'scale-[1.06] blur-lg';

export function BlurProvider({ children }: { children: ReactNode }) {
  const [blurred, setBlurred] = useState(
    () => localStorage.getItem('app-blur') === 'on',
  );

  useEffect(() => {
    localStorage.setItem('app-blur', blurred ? 'on' : 'off');
  }, [blurred]);

  const toggleBlur = useCallback(() => setBlurred((current) => !current), []);

  const value = useMemo(() => ({ blurred, toggleBlur }), [blurred, toggleBlur]);

  return <BlurContext.Provider value={value}>{children}</BlurContext.Provider>;
}

export function useBlur() {
  const context = useContext(BlurContext);
  if (!context) throw new Error('useBlur must be used within BlurProvider');
  return context;
}
