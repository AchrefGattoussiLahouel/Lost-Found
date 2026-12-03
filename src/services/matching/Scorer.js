import { cosine, clamp } from "../../utils/vector.js";
import { haversineMeters } from "../../utils/geo.js";
import { gapHours } from "../../utils/time.js";

export class Scorer {
  constructor(cfg) {
    this.cfg = cfg;
  }

  semanticScore(a, b) {
    return clamp(cosine(a.textEmbedding, b.textEmbedding));
  }

  visualScore(a, b) {
    if (!a.imageEmbedding?.length || !b.imageEmbedding?.length) return null;
    return clamp(cosine(a.imageEmbedding, b.imageEmbedding));
  }

  spatialScore(d) {
    const s = this.cfg.sigmaMeters;
    return Math.exp(-(d * d) / (2 * s * s));
  }

  temporalScore(gap) {
    return Math.exp(-gap / this.cfg.tauHours);
  }

  calculate(scores) {
    const weights = { ...this.cfg.weights };

    if (scores.visual === null) {
      const redistributable = weights.visual;
      weights.visual = 0;

      const textWeights = weights.semantic + weights.spatial + weights.temporal;
      weights.semantic += redistributable * (weights.semantic / textWeights);
      weights.spatial += redistributable * (weights.spatial / textWeights);
      weights.temporal += redistributable * (weights.temporal / textWeights);
    }

    const totalWeight =
      weights.semantic +
      (scores.visual === null ? 0 : weights.visual) +
      weights.spatial +
      weights.temporal;

    const weightedTotal =
      scores.semantic * weights.semantic +
      (scores.visual === null ? 0 : scores.visual * weights.visual) +
      scores.spatial * weights.spatial +
      scores.temporal * weights.temporal;

    return clamp(weightedTotal / totalWeight);
  }

  scorePair(lost, found) {
    const scores = {
      semantic: this.semanticScore(lost, found),
      visual: this.visualScore(lost, found),
      spatial: this.spatialScore(
        haversineMeters(
          lost.place.lat,
          lost.place.lng,
          found.place.lat,
          found.place.lng,
        ),
      ),
      temporal: this.temporalScore(gapHours(lost, found)),
    };

    return {
      ...scores,
      total: this.calculate(scores),
    };
  }
}
