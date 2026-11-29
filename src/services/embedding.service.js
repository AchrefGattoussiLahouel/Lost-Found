import {
  pipeline,
  env,
  AutoProcessor,
  CLIPVisionModelWithProjection,
  RawImage,
} from "@huggingface/transformers";
import { norm2 } from "../utils/vector.js";

export class EmbeddingService {
  constructor(cfg) {
    this.cfg = cfg;
    this.textPipe = null;
    this.imgProcessor = null;
    this.imgModel = null;
  }

  async init() {
    env.cacheDir = this.cfg.cacheDir;
    if (!this.textPipe) {
      this.textPipe = await pipeline("feature-extraction", this.cfg.text.id);
    }
  }

  async initImage() {
    if (this.imgProcessor && this.imgModel) return;

    env.cacheDir = this.cfg.cacheDir;
    this.imgProcessor = await AutoProcessor.from_pretrained(this.cfg.image.id);
    this.imgModel = await CLIPVisionModelWithProjection.from_pretrained(
      this.cfg.image.id,
    );
  }

  buildPostText(post) {
    const category = post.category?.name ?? "";
    return [category, post.title, post.description].filter(Boolean).join(" ");
  }

  async embedText(text) {
    const out = await this.textPipe(text, {
      pooling: "mean",
      normalize: true,
    });
    return Array.from(out.data);
  }

  async embedImage(filePath) {
    try {
      await this.initImage();
      const inputs = await this.imgProcessor(await RawImage.read(filePath));
      const { image_embeds } = await this.imgModel(inputs);
      const v = Array.from(image_embeds.data);
      const norm = norm2(v);
      return norm ? v.map((x) => x / norm) : null;
    } catch (error) {
      console.warn(`[Matching] visual embedding unavailable: ${error.message}`);
      return null;
    }
  }
}
