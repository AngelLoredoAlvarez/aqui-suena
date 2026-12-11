"use client";

import { LabsMark } from "@aqui-suena/ui/shared/labs-mark";
import { useLayoutEffect } from "react";

export function BootSplash() {
  useLayoutEffect(() => {
    if ("isTauri" in window) {
      document.documentElement.classList.add("tauri");
    }
  }, []);

  return (
    <div className="boot-splash" role="status" aria-live="polite" aria-label="Cargando Aquí Suena">
      <div className="boot-splash__stack">
        <div className="boot-splash__logo" role="img" aria-label="Logo de Aquí Suena">
          <svg viewBox="87 85 850 850" aria-hidden="true" focusable="false">
            <g fill="none" strokeLinecap="round" strokeWidth="40">
              <path
                className="boot-splash__arc"
                d="M303.2 346.8 A265 265 0 0 0 303.2 673.2"
                stroke="#FF8A65"
              />
              <path
                className="boot-splash__arc"
                d="M720.8 346.8 A265 265 0 0 1 720.8 673.2"
                stroke="#FF8A65"
              />
              <path
                className="boot-splash__arc boot-splash__arc-alt"
                d="M208.6 273 A385 385 0 0 0 208.6 747"
                stroke="#FFC4B3"
              />
              <path
                className="boot-splash__arc boot-splash__arc-alt"
                d="M815.4 273 A385 385 0 0 1 815.4 747"
                stroke="#FFC4B3"
              />
            </g>
            <g transform="translate(512 510) scale(1.1) translate(-512 -510)">
              <path
                d="M400 300 H624 L672 400 a40 40 0 0 1 -80 0 a40 40 0 0 1 -80 0 a40 40 0 0 1 -80 0 a40 40 0 0 1 -80 0 Z"
                fill="#FF8A65"
              />
              <rect x="380" y="475" width="264" height="245" rx="24" fill="#FF8A65" />
              <g fill="#0F1720">
                <rect className="boot-splash__bar" x="442" y="552" width="36" height="90" rx="18" />
                <rect
                  className="boot-splash__bar boot-splash__bar-2"
                  x="494"
                  y="522"
                  width="36"
                  height="150"
                  rx="18"
                />
                <rect
                  className="boot-splash__bar boot-splash__bar-3"
                  x="546"
                  y="542"
                  width="36"
                  height="110"
                  rx="18"
                />
              </g>
            </g>
          </svg>
        </div>
        <h1 className="boot-splash__title">Aquí Suena</h1>
        <div className="boot-splash__track" role="progressbar" aria-label="Cargando">
          <div className="boot-splash__fill" />
        </div>
      </div>
      <div className="boot-splash__by" role="img" aria-label="by 17Labs">
        <span className="boot-splash__by-label">by</span>
        <LabsMark />
      </div>
    </div>
  );
}
