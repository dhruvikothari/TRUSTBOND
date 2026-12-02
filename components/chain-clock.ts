"use client";
import { useEffect, useState } from "react";
import { estimateChainTime } from "../lib/clock";
export function useEstimatedChainTime(chainTime: bigint, observedAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return observedAt ? estimateChainTime(chainTime, observedAt, now) : chainTime;
}
