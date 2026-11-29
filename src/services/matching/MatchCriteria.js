import { haversineMeters } from "../../utils/geo.js";
import { gapHours, foundPrecedesLossHours } from "../../utils/time.js";

export class MatchCriteria {
  constructor(cfg) {
    this.cfg = cfg;
  }

  isSatisfied(lost, found) {
    const distance = haversineMeters(lost.lat, lost.lng, found.lat, found.lng);

    if (distance > this.cfg.maxAllowableDistanceMeters) return false;
    if (foundPrecedesLossHours(lost, found) > this.cfg.maxFoundPrecedeLossHours)
      return false;
    if (gapHours(lost, found) > this.cfg.maxMatchingWindowDays * 24)
      return false;

    return true;
  }

  distance(lost, found) {
    return haversineMeters(lost.lat, lost.lng, found.lat, found.lng);
  }
}
