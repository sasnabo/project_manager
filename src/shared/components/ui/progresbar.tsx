import * as React from "react"

import { cn } from "#/lib/utils"

export type ProgressBarProps = Omit<
  React.ComponentProps<"div">,
  "children"
> & {
  /** Current value (clamped to >= 0 for display). */
  value: number
  /** Scale / capacity. If <= 0, the bar shows empty gray. */
  max: number
}

/**
 * Horizontal value / max bar.
 * - value ≤ max: green fill for value/max, remainder gray.
 * - value > max: green fills the “max” portion (full track width), red shows overflow; total width scales by value/max.
 */
function ProgressBar({
  className,
  value: valueProp,
  max: maxProp,
  role = "progressbar",
  "aria-valuenow": ariaValueNow,
  "aria-valuemin": ariaValueMin = 0,
  "aria-valuemax": ariaValueMax,
  ...props
}: ProgressBarProps) {
  const max = Number.isFinite(maxProp) ? maxProp : 0
  const value = Number.isFinite(valueProp)
    ? Math.max(0, valueProp)
    : 0

  const safeMax = max > 0 ? max : 0
  const over = safeMax > 0 && value > safeMax

  const innerWidthPercent =
    safeMax > 0 ? (over ? (value / safeMax) * 100 : 100) : 100

  const greenFlex = safeMax > 0 ? Math.min(value, safeMax) : 0
  const grayFlex = safeMax > 0 ? Math.max(0, safeMax - value) : 1
  const redFlex = safeMax > 0 ? Math.max(0, value - safeMax) : 0

  const ariaMax =
    ariaValueMax ?? (safeMax > 0 ? safeMax : undefined)
  const ariaNow = ariaValueNow ?? value

  return (
    <div
      data-slot="progress-bar"
      role={role}
      aria-valuenow={ariaNow}
      aria-valuemin={ariaValueMin}
      aria-valuemax={ariaMax}
      className={cn("h-2 w-full overflow-visible", className)}
      {...props}
    >
      <div
        className={cn(
          "flex h-full min-h-2 overflow-hidden rounded-full transition-[width] duration-200 ease-out",
          safeMax === 0 && "bg-muted",
        )}
        style={{ width: `${innerWidthPercent}%` }}
      >
        {safeMax > 0 ? (
          <>
            {greenFlex > 0 && (
              <div
                className="min-w-0 shrink-0 bg-emerald-500 dark:bg-emerald-600"
                style={{ flex: greenFlex }}
              />
            )}
            {grayFlex > 0 && !over && (
              <div
                className="min-w-0 shrink-0 bg-muted-foreground/25"
                style={{ flex: grayFlex }}
              />
            )}
            {redFlex > 0 && (
              <div
                className="min-w-0 shrink-0 bg-red-500 dark:bg-red-600"
                style={{ flex: redFlex }}
              />
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}

export { ProgressBar }
