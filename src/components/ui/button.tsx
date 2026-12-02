import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-[var(--ease-out)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_40%,transparent),0_8px_30px_-8px_color-mix(in_srgb,var(--accent)_55%,transparent)]",
        secondary: "glass text-fg hover:border-[color-mix(in_srgb,var(--fg)_28%,transparent)] hover:bg-[color-mix(in_srgb,var(--card)_90%,transparent)]",
        outline: "border border-line-strong text-fg hover:border-accent/60 hover:text-brand",
        ghost: "text-muted hover:text-fg hover:bg-ink/5",
        danger: "bg-danger/90 text-white hover:bg-danger",
        link: "text-brand underline-offset-4 hover:underline rounded-none px-0",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        md: "h-11 px-6 text-[14px]",
        lg: "h-[52px] px-7 text-[15px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
