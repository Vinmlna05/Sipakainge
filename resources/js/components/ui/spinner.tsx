import { cn } from "@/lib/utils"

function Spinner({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "skeleton-shimmer inline-block size-4 rounded-full align-middle",
        className
      )}
      {...props}
    />
  )
}

export { Spinner }
