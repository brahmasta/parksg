import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const headingVariants = cva("font-heading typography-heading text-balance", {
  variants: {
    size: {
      display: "text-5xl sm:text-6xl lg:text-8xl",
      xl: "text-4xl sm:text-5xl lg:text-6xl",
      lg: "text-3xl sm:text-4xl lg:text-5xl",
      md: "text-2xl sm:text-3xl",
      sm: "text-xl sm:text-2xl",
    },
    tone: {
      default: "text-ploy-text-primary",
      inverse: "text-ploy-text-inverse",
      inherit: "",
    },
  },
  defaultVariants: { size: "lg", tone: "default" },
});

export type HeadingProps = React.HTMLAttributes<HTMLHeadingElement> &
  VariantProps<typeof headingVariants> & { as?: "h1" | "h2" | "h3" | "h4" };

/**
 * Space Grotesk heading. Sizes display, xl, lg, md, sm; tones default, inverse, inherit; `as` sets the tag (default h2).
 */
export function Heading({ as: Tag = "h2", size, tone, className, ...props }: HeadingProps) {
  return <Tag className={cn(headingVariants({ size, tone }), className)} {...props} />;
}

const textVariants = cva("font-body typography-body text-pretty", {
  variants: {
    size: {
      lg: "text-lg sm:text-xl",
      md: "text-base sm:text-lg",
      sm: "text-sm",
      xs: "text-xs",
    },
    tone: {
      default: "text-ploy-text-primary",
      muted: "text-ploy-text-secondary",
      inverse: "text-ploy-text-inverse",
      "inverse-muted": "text-ploy-text-inverse-secondary",
      inherit: "",
    },
  },
  defaultVariants: { size: "md", tone: "muted" },
});

export type TextProps = React.HTMLAttributes<HTMLParagraphElement> &
  VariantProps<typeof textVariants> & { as?: "p" | "span" | "div" };

/**
 * Plus Jakarta Sans body text. Sizes lg, md, sm, xs; tones default, muted, inverse, inverse-muted, inherit.
 */
export function Text({ as: Tag = "p", size, tone, className, ...props }: TextProps) {
  return <Tag className={cn(textVariants({ size, tone }), className)} {...props} />;
}

/**
 * Centered page-width wrapper with responsive side padding. `width` narrow (prose), default, wide.
 */
export function Container({
  width = "default",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { width?: "narrow" | "default" | "wide" }) {
  const max = { narrow: "max-w-3xl", default: "max-w-7xl", wide: "max-w-[88rem]" }[width];
  return <div className={cn("mx-auto w-full px-5 sm:px-8", max, className)} {...props} />;
}
