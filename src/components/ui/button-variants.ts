import { cva } from "class-variance-authority";

/**
 * Button styles shared by <Button> and link-styled anchors (`buttonVariants`).
 * primary: mint brand fill with ink text (the app icon's colours).
 * secondary: white with a cool border, for light sections.
 * ink: deep ink-green fill, for mint or photo backgrounds.
 * outline-inverse: translucent outline for dark or photo sections.
 */
export const buttonVariants = cva(
  "typography-button font-button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-button border transition-[background-color,border-color,color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-ploy-button-primary-border bg-ploy-button-primary-background text-ploy-button-primary-text hover:bg-ploy-accent-primary-300",
        secondary:
          "border-ploy-button-secondary-border bg-ploy-button-secondary-background text-ploy-button-secondary-text hover:border-ploy-accent-secondary hover:text-ploy-accent-secondary-700",
        ink: "border-ploy-background-inverse bg-ploy-background-inverse text-ploy-text-inverse hover:bg-ploy-neutral-inverse-s3",
        "outline-inverse":
          "border-ploy-border-inverse bg-ploy-neutral-inverse-s0/30 text-ploy-text-inverse hover:border-ploy-accent-primary hover:text-ploy-accent-primary",
      },
      size: {
        sm: "h-10 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-14 px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
