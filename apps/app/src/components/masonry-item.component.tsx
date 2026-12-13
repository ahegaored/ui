'use client';

import { type ReactNode, useLayoutEffect, useRef } from 'react';

export function MasonryItem({ children }: { children: ReactNode }) {
  const itemRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const item = itemRef.current;
    const content = contentRef.current;
    if (!item || !content) return;

    const resize = () => {
      item.style.gridRowEnd = `span ${Math.max(1, Math.ceil(content.getBoundingClientRect().height))}`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={itemRef} className="min-w-0 self-start">
      <div ref={contentRef} className="grid gap-2 pb-2">
        {children}
      </div>
    </div>
  );
}
