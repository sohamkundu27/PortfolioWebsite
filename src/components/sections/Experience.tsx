import { ExperienceReplay } from "./experience-replay/ExperienceReplay";
import { currentMonth } from "./experience-replay/model";

export function Experience() {
  return <ExperienceReplay initialNow={currentMonth(Date.now())} />;
}
