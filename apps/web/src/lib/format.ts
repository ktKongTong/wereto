export function formatDurationParts(totalSeconds: number): { hours: number; minutes: number } {
  const seconds = Math.max(0, Math.round(totalSeconds));
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
  };
}

export function formatDuration(totalSeconds: number): string {
  return formatDurationLong(totalSeconds);
}

export function formatDurationLong(totalSeconds: number): string {
  const { hours, minutes } = formatDurationParts(totalSeconds);

  if (hours === 0) {
    return `${minutes} 分钟`;
  }

  if (minutes === 0) {
    return `${formatNumber(hours)} 小时`;
  }

  return `${formatNumber(hours)} 小时 ${minutes} 分`;
}

export function formatDurationTight(totalSeconds: number): string {
  const { hours, minutes } = formatDurationParts(totalSeconds);

  if (hours === 0) {
    return `${minutes} 分`;
  }

  return minutes === 0 ? `${formatNumber(hours)} 小时` : `${formatNumber(hours)} 小时 ${minutes} 分`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN").format(value);
}

export function formatDate(timestamp: number): string {
  if (!timestamp) {
    return "未知时间";
  }

  return new Date(timestamp * 1000).toISOString().slice(0, 10);
}

export function formatDateDots(timestamp: number): string {
  return formatDate(timestamp).replaceAll("-", ".");
}

export function formatIsoDateDots(value: string): string {
  return value.replaceAll("-", ".");
}

export function formatMonthDay(value: string): string {
  return value.slice(5).replace("-", ".");
}

export function formatCompare(compare: number | undefined): string {
  if (compare === undefined) {
    return "暂无";
  }

  const percentage = Math.round(compare * 100);
  return percentage > 0 ? `+${percentage}%` : `${percentage}%`;
}

export function formatCompareSentence(compare: number | undefined): string | null {
  if (compare === undefined) {
    return null;
  }

  const percentage = Math.round(Math.abs(compare) * 100);
  if (percentage === 0) {
    return "与上一年持平。";
  }

  return compare > 0 ? `比上一年多 ${percentage}%。` : `比上一年少 ${percentage}%。`;
}

export function formatDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
