import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button m3-state inline-flex shrink-0 items-center justify-center gap-2 border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap outline-none select-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        filled: "bg-primary text-primary-foreground hover:shadow-[var(--m3-elevation-1)]",
        default: "bg-primary text-primary-foreground hover:shadow-[var(--m3-elevation-1)]",
        elevated:
          "bg-[var(--md-surface-container-low)] text-primary shadow-[0_1px_2px_rgb(0_0_0/0.3),0_1px_3px_1px_rgb(0_0_0/0.15)] hover:bg-[var(--md-surface-container)]",
        tonal: "bg-secondary text-secondary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        outlined: "border-[var(--md-outline)] bg-transparent text-primary",
        outline: "border-[var(--md-outline)] bg-transparent text-primary",
        text: "bg-transparent px-3 text-primary",
        ghost: "bg-transparent px-3 text-primary hover:bg-[var(--md-secondary-container)] hover:text-[var(--md-on-secondary-container)]",
        danger: "bg-destructive text-destructive-foreground",
        destructive: "bg-destructive text-destructive-foreground",
        link: "px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-6 rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        sm: "h-8 px-4 text-xs rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        xs: "h-7 px-3 text-xs rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        lg: "h-14 px-7 text-base rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        icon: "size-10 p-0 rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        "icon-sm": "size-8 p-0 rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
        "icon-lg": "size-12 p-0 rounded-[var(--shape-full)] active:rounded-[var(--shape-md)]",
      },
    },
    defaultVariants: {
      variant: "filled",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "filled",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
