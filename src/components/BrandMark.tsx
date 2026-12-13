import { useState } from "react";

interface LogoProps {
  className?: string;
}

/**
 * 簡約連續線條「M」字 Logo（馬卡龍柔粉黏土質感）
 */
export function MuseMLogo({ className = "w-7 h-7" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="museClayGrad" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF96B1" />
          <stop offset="100%" stopColor="#FF6B93" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="11" fill="url(#museClayGrad)" />
      <path
        d="M8.5 25V13.8C8.5 11.4 11.35 10.2 13.05 11.9L18 17.1L22.95 11.9C24.65 10.2 27.5 11.4 27.5 13.8V25"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 可愛圓臉吉祥物內嵌 SVG 小圖示（用於導覽列與分享卡片）
 */
export function MascotFaceIcon({ className = "w-7 h-7" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16.5" fill="#F2E6D5" stroke="#E5D4BE" strokeWidth="1.2" />
      <ellipse cx="18" cy="18.5" rx="11.5" ry="9.8" fill="#FFF7EB" />
      <ellipse cx="11.8" cy="20.4" rx="2.5" ry="1.5" fill="#FF9EB5" fillOpacity="0.72" />
      <ellipse cx="24.2" cy="20.4" rx="2.5" ry="1.5" fill="#FF9EB5" fillOpacity="0.72" />
      <circle cx="13.5" cy="17.8" r="1.65" fill="#2E2538" />
      <circle cx="14.1" cy="17.2" r="0.45" fill="#FFFFFF" />
      <circle cx="22.5" cy="17.8" r="1.65" fill="#2E2538" />
      <circle cx="23.1" cy="17.2" r="0.45" fill="#FFFFFF" />
      <path
        d="M15.8 20.6C16.5 21.7 19.5 21.7 20.2 20.6"
        stroke="#2E2538"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface MascotAvatarProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * 使用者上傳之吉祥物圖片元件（內建載入失敗自動降級至內嵌 SVG，確保零破圖）
 */
export function MascotImage({ src, alt, className = "w-14 h-14" }: MascotAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-3xl bg-[#FFF3F7] border border-[#F5DCE6] ${className}`}
        aria-label={alt}
      >
        <MascotFaceIcon className="w-3/4 h-3/4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-white ${className}`}
    />
  );
}
