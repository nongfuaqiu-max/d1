/**
 * 蛋仔惊魂夜：3秒抉择 — 外层薄壳入口
 * 仅负责全屏 Canvas 挂载、自适应高 DPR 缩放与单击事件转发；
 * 所有游戏画面、角色、气泡、倒计时、选项按钮和结局图鉴均在 Canvas 2D 内渲染。
 */

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { EggyGameEngine } from './engine/gameEngine';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<EggyGameEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new EggyGameEngine(canvas);
    engineRef.current = engine;
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    observer?.observe(container);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    engineRef.current?.handleSingleClick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse') {
      engineRef.current?.handlePointerMove(e.clientX, e.clientY);
    }
  };

  return (
    <main className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#0B0718] flex items-center justify-center">
      <div ref={containerRef} className="w-full h-full relative">
        <canvas
          ref={canvasRef}
          data-testid="eggy-canvas"
          aria-label="蛋仔惊魂夜：3秒抉择 互动剧场画布"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          className="block w-full h-full cursor-pointer select-none touch-manipulation"
        />
      </div>
    </main>
  );
}
