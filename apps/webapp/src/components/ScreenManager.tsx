import React, { useState, useRef } from "react";
import PlayerScreen from "../screens/PlayerScreen";
import ProfileScreen from "../screens/ProfileScreen";
import SharedScreen from "../screens/SharedScreen";

export function ScreenManager() {
  const [activeScreenIndex, setActiveScreenIndex] = useState<number>(1);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const touchStartX = useRef<number>(0);
  const touchCurrentX = useRef<number>(0);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    touchStartX.current = e.targetTouches[0].clientX;
    touchCurrentX.current = e.targetTouches[0].clientX;
    setDragOffset(0);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    touchCurrentX.current = e.targetTouches[0].clientX;
    const diff = touchCurrentX.current - touchStartX.current;

    if (e.cancelable) {
      e.preventDefault();
    }

    if (
      (activeScreenIndex === 0 && diff > 0) ||
      (activeScreenIndex === 2 && diff < 0)
    ) {
      setDragOffset(diff * 0.3);
    } else {
      setDragOffset(diff);
    }
  };

  const onTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const diff = touchCurrentX.current - touchStartX.current;

    if (diff < -minSwipeDistance && activeScreenIndex < 2) {
      setActiveScreenIndex((prev) => prev + 1);
    } else if (diff > minSwipeDistance && activeScreenIndex > 0) {
      setActiveScreenIndex((prev) => prev - 1);
    }

    setDragOffset(0);
  };

  const getTransformStyle = () => {
    const baseTranslate = -activeScreenIndex * 100;
    if (isDragging || dragOffset !== 0) {
      return `translateX(calc(${baseTranslate}vw + ${dragOffset}px))`;
    }
    return `translateX(${baseTranslate}vw)`;
  };

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-zinc-950 text-white select-none">
      <div
        className="lg:hidden fixed inset-0 w-screen h-screen overflow-hidden overscroll-none touch-none"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div
          className={`flex w-[300vw] h-screen ${
            isDragging
              ? "transition-none"
              : "transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
          }`}
          style={{ transform: getTransformStyle() }}
        >
          <div className="w-screen h-screen shrink-0 overflow-y-auto overscroll-none">
            <ProfileScreen />
          </div>
          <div className="w-screen  h-screen shrink-0overflow-y-auto overscroll-none">
            <PlayerScreen />
          </div>
          <div className="w-screen h-screen shrink-0 overflow-y-auto overscroll-none">
            <SharedScreen />
          </div>
        </div>

        <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center gap-2 z-20 pointer-events-none">
          {[0, 1, 2].map((index) => (
            <button
              key={index}
              onClick={() => {
                setActiveScreenIndex(index);
                setDragOffset(0);
              }}
              className={`h-2 rounded-full transition-all duration-300 pointer-events-auto ${
                activeScreenIndex === index
                  ? "w-6 bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                  : "w-2 bg-zinc-700"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="hidden lg:flex w-screen h-screen overflow-hidden bg-zinc-950 p-4 gap-4">
        <div className="w-80 h-full shrink-0 bg-zinc-900/50 border border-zinc-800/60 rounded-2xl overflow-y-auto shadow-xl">
          <ProfileScreen />
        </div>
        <div className="flex-1 h-full bg-zinc-900/80 border border-zinc-800/80 rounded-2xl overflow-y-auto shadow-2xl relative">
          <PlayerScreen />
        </div>
        <div className="w-96 h-full shrink-0 bg-zinc-900/50 border border-zinc-800/60 rounded-2xl overflow-y-auto shadow-xl">
          <SharedScreen />
        </div>
      </div>
    </div>
  );
}
