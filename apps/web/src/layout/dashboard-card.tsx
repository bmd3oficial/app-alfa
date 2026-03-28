import { cn } from "@/lib/utils"
import * as React from "react"
import { motion, HTMLMotionProps, ForwardRefComponent } from "framer-motion"

interface DashboardCardProps extends HTMLMotionProps<"div"> {
  className?: string
  children: React.ReactNode
  onAnimationComplete?: () => void
}

const DashboardCard = React.forwardRef<HTMLDivElement, DashboardCardProps>(
  ({ className, children, onAnimationComplete, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn("bg-white p-4 rounded-lg shadow-md", className)}
        onAnimationComplete={onAnimationComplete}
        {...props}
      >
        {children}
      </motion.div>
    )
  }
)

DashboardCard.displayName = "DashboardCard"

export default DashboardCard as ForwardRefComponent<
  HTMLDivElement,
  DashboardCardProps
> 