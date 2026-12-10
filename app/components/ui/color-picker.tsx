"use client";

import * as React from "react";
import { cn } from "~/lib/utils";

export interface HsbColor {
  /** Hue in degrees [0, 360] */
  h: number;
  /** Saturation in percent [0, 100] */
  s: number;
  /** Brightness (value) in percent [0, 100] */
  b: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hexToHsb(hex: string): HsbColor {
  const clean = hex.replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { h: 221, s: 84, b: 92 };
  }

  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const bVal = Number.parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, bVal);
  const min = Math.min(r, g, bVal);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) {
      h = 60 * (((g - bVal) / delta) % 6);
    } else if (max === g) {
      h = 60 * ((bVal - r) / delta + 2);
    } else {
      h = 60 * ((r - g) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (delta / max) * 100;
  const b = max * 100;

  return { h, s, b };
}

export function hsbToHex(h: number, s: number, b: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(b, 0, 100) / 100;

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r = 0;
  let g = 0;
  let bl = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    bl = x;
  } else if (hue < 240) {
    g = x;
    bl = c;
  } else if (hue < 300) {
    r = x;
    bl = c;
  } else {
    r = c;
    bl = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`.toUpperCase();
}

export interface ColorAreaProps extends Omit<
  React.ComponentProps<"div">,
  "onChange"
> {
  hue: number;
  saturation: number;
  brightness: number;
  onChange: (next: { s: number; b: number }) => void;
}

function ColorArea({
  hue,
  saturation,
  brightness,
  onChange,
  className,
  ...props
}: ColorAreaProps) {
  const areaRef = React.useRef<HTMLDivElement>(null);

  const updateFromPointer = React.useCallback(
    (clientX: number, clientY: number) => {
      const rect = areaRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nextS = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      const nextB = clamp(
        (1 - (clientY - rect.top) / rect.height) * 100,
        0,
        100,
      );
      onChange({ s: nextS, b: nextB });
    },
    [onChange],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    updateFromPointer(event.clientX, event.clientY);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    let nextS = saturation;
    let nextB = brightness;

    switch (event.key) {
      case "ArrowRight":
        nextS = clamp(saturation + step, 0, 100);
        break;
      case "ArrowLeft":
        nextS = clamp(saturation - step, 0, 100);
        break;
      case "ArrowUp":
        nextB = clamp(brightness + step, 0, 100);
        break;
      case "ArrowDown":
        nextB = clamp(brightness - step, 0, 100);
        break;
      default:
        return;
    }

    event.preventDefault();
    onChange({ s: nextS, b: nextB });
  };

  const thumbColor = hsbToHex(hue, saturation, brightness);

  return (
    <div
      ref={areaRef}
      aria-label="Saturação e brilho"
      aria-roledescription="seletor de cor 2D"
      className={cn(
        "relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-(--u-radius-sm) border border-border outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      data-slot="color-area"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      role="slider"
      style={{
        backgroundColor: `hsl(${hue}, 100%, 50%)`,
        backgroundImage:
          "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
      }}
      tabIndex={0}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/25"
        style={{
          backgroundColor: thumbColor,
          left: `${clamp(saturation, 0, 100)}%`,
          top: `${100 - clamp(brightness, 0, 100)}%`,
        }}
      />
    </div>
  );
}

export interface ColorHueSliderProps extends Omit<
  React.ComponentProps<"div">,
  "onChange"
> {
  hue: number;
  onChange: (hue: number) => void;
}

function ColorHueSlider({
  hue,
  onChange,
  className,
  ...props
}: ColorHueSliderProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);

  const updateFromPointer = React.useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      onChange(ratio * 360);
    },
    [onChange],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    updateFromPointer(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    updateFromPointer(event.clientX);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 15 : 3;
    let nextHue = hue;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextHue = clamp(hue + step, 0, 360);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        nextHue = clamp(hue - step, 0, 360);
        break;
      case "Home":
        nextHue = 0;
        break;
      case "End":
        nextHue = 360;
        break;
      default:
        return;
    }

    event.preventDefault();
    onChange(nextHue);
  };

  const normalizedHue = clamp(hue, 0, 360);

  return (
    <div
      ref={trackRef}
      aria-label="Matiz"
      aria-valuemax={360}
      aria-valuemin={0}
      aria-valuenow={Math.round(normalizedHue)}
      className={cn(
        "relative h-3 w-full cursor-pointer touch-none rounded-full border border-border outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      data-slot="color-hue-slider"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      role="slider"
      style={{
        backgroundImage:
          "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
      }}
      tabIndex={0}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/25"
        style={{
          backgroundColor: `hsl(${normalizedHue}, 100%, 50%)`,
          left: `${(normalizedHue / 360) * 100}%`,
        }}
      />
    </div>
  );
}

export { ColorArea, ColorHueSlider };
