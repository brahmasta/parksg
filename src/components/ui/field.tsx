import * as React from "react";
import { cn } from "@/lib/utils";

/** Shared look for text inputs, selects and textareas. */
const controlClass =
  "w-full rounded-input border border-ploy-input-border bg-ploy-input-background px-4 text-base text-ploy-text-primary placeholder:text-ploy-text-secondary/70 transition-colors hover:border-ploy-accent-secondary focus:border-ploy-accent-secondary focus:outline-none focus:ring-4 focus:ring-ploy-accent-primary/30";

/**
 * Labelled form field wrapper. Pass `label`, `htmlFor` and an Input, Select or Textarea as children; `hint` adds a muted line under the label.
 */
export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ploy-text-primary">
        {label}
        {hint && <span className="ml-2 font-normal text-ploy-text-secondary">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

/**
 * Text input on the input tokens, 3rem tall, with a mint focus ring.
 */
export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, "h-12", className)} {...props} />;
}

/**
 * Native select styled like Input.
 */
export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(controlClass, "h-12 appearance-auto", className)} {...props} />;
}

/**
 * Multi-line text field styled like Input.
 */
export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "min-h-40 py-3", className)} {...props} />;
}
