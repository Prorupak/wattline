import type { UsageDay } from "../../domain/calculations/timeline";
import {
  formatKwh,
  formatWeekday,
  formatDate,
} from "../../presentation/format";
import { QualityLabel } from "./quality-label";

export function ReadingsTable({
  days,
  caption,
  dateStyle = "full",
}: {
  days: readonly UsageDay[];
  caption: string;
  dateStyle?: "full" | "short";
}) {
  const format = dateStyle === "full" ? formatDate : formatWeekday;
  return (
    <table className="w-full text-body">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-border text-left text-caption text-muted-foreground">
          <th scope="col" className="py-2 pr-3 font-medium">
            Date
          </th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">
            Consumption
          </th>
          <th scope="col" className="py-2 pl-3 font-medium sm:pl-8">
            Reading quality
          </th>
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date} className="border-b border-divider last:border-0">
            <th
              scope="row"
              className="py-2.5 pr-3 text-left font-normal whitespace-nowrap"
            >
              <time dateTime={day.date}>{format(day.date)}</time>
            </th>
            <td className="py-2.5 pr-3 text-right tabular-nums">
              {day.quality === "missing" ? (
                <>
                  <span aria-hidden="true" className="text-muted-foreground">
                    –
                  </span>
                  <span className="sr-only">Not available</span>
                </>
              ) : (
                formatKwh(day.consumptionWh)
              )}
            </td>
            <td className="w-2/5 py-2.5 pl-3 sm:pl-8">
              <QualityLabel quality={day.quality} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
