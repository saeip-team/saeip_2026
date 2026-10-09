import type { HTMLAttributes } from 'react'

/** 펜으로 대충 그은 네모 칸 */
export default function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`sketch p-5 ${className}`} {...rest} />
}
