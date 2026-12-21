export const LEVELS = 100;
export const WORLDS = [
  ['Sunrise Bay', 'Catch the lightning balloon', '#31cbff'],
  ['Coral Pier', 'Collect a shield against danger', '#f87752'],
  ['Plum Parade', 'Dodge purple decoys', '#9c69ed'],
  ['Breeze Park', 'Watch the drifting balloons', '#18c499'],
  ['Golden Loop', 'Catch coins for double points', '#f4a000'],
  ['Aurora Lane', 'Look out for quick triples', '#5075ea'],
  ['Cherry Falls', 'Follow the changing rhythm', '#ec5096'],
  ['Cloud Castle', 'Cross the court between catches', '#6363da'],
  ['Star Festival', 'Mix dodges with fast volleys', '#ae4fca'],
  ['Crown Summit', 'Master the final sprint', '#dd7c19'],
];
export const worldIndex = level => Math.floor((level - 1) / 10);
export const clampLevel = level => Number.isFinite(level) ? Math.max(1, Math.min(LEVELS, Math.trunc(level))) : 1;

export function lesson(level){
  if(level<=3)return 'Lightning gives 4s of auto-catch + shield';
  if(level<=10)return 'Dodge bombs marked with an ×';
  if(level<=20)return 'Shield blocks one hit for up to 4s';
  if(level<=30)return 'Skip purple decoys marked ×';
  if(level<=40)return 'Windy skies! Follow the rings';
  if(level<=50)return 'Catch ×2 for 8s of double points';
  return WORLDS[worldIndex(level)][1];
}

// Keep old non-consecutive wins and scores. A gap in a pre-v4 save still
// closes the path until the player has cleared every preceding level.
export function unlockedThrough(records){
  const first=records.findIndex(record=>!record.stars);
  return first<0 ? LEVELS : first+1;
}

export function canStart(records,level){
  return Number.isInteger(level)&&level>=1&&level<=unlockedThrough(records);
}
