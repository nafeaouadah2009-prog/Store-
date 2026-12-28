import React from 'react';
import {
  ICON_SIZES,
  ICON_STROKE_WIDTH,
  type IconSize,
} from '../../styles/designTokens';

export interface StudioIconProps {
  icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number | string;
    'aria-hidden'?: boolean;
  }>;
  size?: IconSize;
  strokeWidth?: number;
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Standardizes Lucide iconography across CreatorFlow with consistent
 * size scale, stroke weight (1.75), alignment, and accessibility defaults.
 */
export const StudioIcon: React.FC<StudioIconProps> = ({
  icon: IconComponent,
  size = 'sm',
  strokeWidth = ICON_STROKE_WIDTH,
  className = '',
  decorative = true,
  label,
}) => {
  return (
    <IconComponent
      className={`${ICON_SIZES[size]} ${className}`}
      strokeWidth={strokeWidth}
      aria-hidden={decorative && !label ? true : undefined}
      {...(label ? { 'aria-label': label, role: 'img' } : {})}
    />
  );
};
