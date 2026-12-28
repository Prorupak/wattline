import {
  CheckCircleIcon,
  CircleDashedIcon,
  WaveSineIcon,
} from "@phosphor-icons/react/ssr";
import { QUALITY_LABELS, type DayQuality } from "../../presentation/view-model";

const STYLES = {
  measured: { Icon: CheckCircleIcon, className: "text-muted-foreground" },
  estimated: { Icon: WaveSineIcon, className: "text-warning" },
  missing: { Icon: CircleDashedIcon, className: "text-muted-foreground" },
} satisfies Record<
  DayQuality,
  { Icon: typeof CheckCircleIcon; className: string }
>;

export function QualityLabel({ quality }: { quality: DayQuality }) {
  const { Icon, className } = STYLES[quality];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon aria-hidden className={`size-4 ${className}`} />
      {QUALITY_LABELS[quality]}
    </span>
  );
}
