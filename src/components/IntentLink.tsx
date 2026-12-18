"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * 鼠标移上去 / 手指按下 / 键盘聚焦时，提前把目标页面的完整数据取回来。
 * 从"想点"到"真正点下"通常有 100–300 毫秒，够把详情页提前加载好，点下去基本是秒开。
 * 不在一进入屏幕就全量预取：列表页一屏有几十张卡片，全取会给服务器很大压力。
 */
export function IntentLink({ onMouseEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...props}
      prefetch={intent ? true : null}
      onMouseEnter={(e) => {
        setIntent(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
    />
  );
}
