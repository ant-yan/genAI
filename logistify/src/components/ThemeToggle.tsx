"use client";

import { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const [flipping, setFlipping] = useState(false);

  function handleClick() {
    if (flipping) return;
    setFlipping(true);
    // Swap theme at the midpoint of the flip (150ms)
    setTimeout(() => toggleTheme(), 150);
    // Reset flipping state after animation completes (300ms)
    setTimeout(() => setFlipping(false), 300);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="flex h-9 w-9 items-center justify-center rounded-xl text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-navy]"
      style={{ perspective: "200px" }}
      aria-label="Toggle dark mode"
    >
      <span
        className="flex items-center justify-center"
        style={{
          transformStyle: "preserve-3d",
          transition: "transform 300ms ease-in-out",
          transform: flipping ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {theme === "dark" ? (
          <Sun className="h-[18px] w-[18px]" strokeWidth={1.8} />
        ) : (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.8} />
        )}
      </span>
    </button>
  );
}
