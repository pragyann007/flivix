"use client";

import React, { useState } from "react";

interface CreatorAvatarProps {
  username: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
  bgClass?: string;
}

export function CreatorAvatar({
  username,
  avatarUrl,
  sizeClass = "h-9 w-9",
  textClass = "text-sm",
  bgClass = "bg-[#1B1C19] text-[#FBF9F4]",
}: CreatorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (username?.trim().charAt(0) || "C").toUpperCase();

  if (avatarUrl && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={`${username} avatar`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 border-2 border-[#1B1C19] object-cover`}
      />
    );
  }

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center border-2 border-[#1B1C19] ${bgClass} font-display ${textClass} font-bold`}
    >
      {initial}
    </div>
  );
}
