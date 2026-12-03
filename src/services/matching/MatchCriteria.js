import { haversineMeters } from "../../utils/geo.js";
import { gapHours, foundPrecedesLossHours } from "../../utils/time.js";

export class MatchCriteria {
  constructor(cfg) {
    this.cfg = cfg;
  }

  isSatisfied(lost, found) {
    const distance = haversineMeters(
      lost.place.lat,
      lost.place.lng,
      found.place.lat,
      found.place.lng,
    );

    if (distance > this.cfg.maxAllowableDistanceMeters) return false;
    if (foundPrecedesLossHours(lost, found) > this.cfg.maxFoundPrecedeLossHours)
      return false;
    if (gapHours(lost, found) > this.cfg.maxMatchingWindowDays * 24)
      return false;

    return true;
  }

  distance(lost, found) {
    return haversineMeters(
      lost.place.lat,
      lost.place.lng,
      found.place.lat,
      found.place.lng,
    );
  }
}
