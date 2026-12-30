"use client";

import React, { useEffect } from "react";

type ProductVisual3DProps = {
  imageUrl: string;
  mediaType?: string;
  model3dUrl?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  interactive3D?: boolean;
};

export function ProductVisual3D({
  imageUrl,
  mediaType = "image",
  model3dUrl = "",
  alt,
  className = "h-full w-full object-contain",
  style,
  interactive3D = true
}: ProductVisual3DProps) {
  const has3DModel = Boolean(model3dUrl) && mediaType === "model3d";
  const hasVideoClip = Boolean(model3dUrl) && mediaType === "video";

  useEffect(() => {
    if (has3DModel) {
      import("@google/model-viewer").catch(() => {
        // ignore if already registered or offline
      });
    }
  }, [has3DModel]);

  if (has3DModel) {
    return React.createElement("model-viewer", {
      src: model3dUrl,
      poster: imageUrl || undefined,
      alt,
      "camera-controls": interactive3D ? true : undefined,
      "auto-rotate": true,
      "auto-rotate-delay": "0",
      "rotation-per-second": "22deg",
      "shadow-intensity": "1",
      "environment-image": "neutral",
      "interaction-prompt": "none",
      className,
      style: {
        backgroundColor: "transparent",
        width: "100%",
        height: "100%",
        ...style
      }
    });
  }

  if (hasVideoClip) {
    return (
      <video
        src={model3dUrl}
        poster={imageUrl || undefined}
        autoPlay
        loop
        muted
        playsInline
        className={className}
        style={{ backgroundColor: "transparent", ...style }}
      />
    );
  }

  return <img src={imageUrl} alt={alt} className={className} style={style} />;
}
