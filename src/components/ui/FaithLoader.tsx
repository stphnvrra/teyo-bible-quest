"use client";

import { useEffect, useState } from "react";

const faithMessages = [
  "Hallelujah!",
  "Jesus is Lord!",
  "Glory to God!",
  "Praise the Lord!",
  "God is Good!",
  "Blessed Be His Name!",
  "Walking in Faith!",
  "Growing in God's Word!",
  "Keep the Faith!",
  "Let Everything That Has Breath Praise the Lord!",
  "Your Next Bible Quest Awaits!",
  "Preparing Your Scripture Journey!",
  "Loading God's Word!",
  "Ready to Grow in Faith?",
  "All Glory Belongs to God!",
];

interface FaithLoaderProps {
  message?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export type { FaithLoaderProps };

/**
 * Faith-inspired loading component with rotating Christian messages.
 * Used throughout the application for a consistent, uplifting loading experience.
 */
export function FaithLoader({
  message,
  fullScreen = false,
  size = "md",
  className = "",
}: FaithLoaderProps) {
  const [currentMessage, setCurrentMessage] = useState(
    message ?? faithMessages[0]
  );

  useEffect(() => {
    // If a specific message is provided, don't rotate
    if (message) {
      setCurrentMessage(message);
      return;
    }

    let index = 0;

    const interval = window.setInterval(() => {
      index = (index + 1) % faithMessages.length;
      setCurrentMessage(faithMessages[index]);
    }, 2500);

    return () => window.clearInterval(interval);
  }, [message]);

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-12 w-12",
    lg: "h-16 w-16",
  };

  const textSizeClasses = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
  };

  const descriptionSizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  const content = (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className={`
        flex flex-col items-center justify-center gap-3
        ${fullScreen ? "fixed inset-0 z-50" : "py-8"}
        ${className}
      `}
    >
      <div
        aria-hidden="true"
        className={`
          animate-spin rounded-full border-4 border-border border-t-primary
          ${sizeClasses[size]}
          motion-reduce:animate-none
        `}
      />

      <p className={`font-display font-bold text-text-primary ${textSizeClasses[size]}`}>
        {currentMessage}
      </p>

      <p className={`text-text-muted ${descriptionSizeClasses[size]}`}>
        Preparing your Scripture journey...
      </p>

      <span className="sr-only">Loading</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
        {content}
      </div>
    );
  }

  return content;
}

/**
 * A compact inline loading spinner for inline loading states.
 */
export function InlineLoader({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizeClasses = {
    sm: "h-4 w-4 border-2",
    md: "h-6 w-6 border-2",
    lg: "h-8 w-8 border-3",
  };

  return (
    <div
      aria-hidden="true"
      className={`${className} animate-spin rounded-full border-border border-t-primary ${sizeClasses[size]} motion-reduce:animate-none`}
    />
  );
}