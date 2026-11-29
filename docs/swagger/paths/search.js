import { body, res, ref, secured, query } from "../helpers.js";
import { INTENTS, POST_STATUS } from "../../../src/constants/post.js";

const intent = { type: "string", enum: Object.values(INTENTS) };

const searchResult = res("Search results", {
  type: "object",
  properties: {
    data: { type: "array", items: ref("SearchPost") },
    pagination: ref("PageMeta"),
    suggestions: {
      type: "array",
      items: { type: "string" },
      description: "Tips shown only when there are 0 results",
    },
    synonymsAdded: { type: "array", items: { type: "string" } },
  },
});

const autocompleteResult = res("Suggestions", {
  type: "object",
  properties: {
    query: { type: "string" },
    suggestions: {
      type: "object",
      properties: {
        posts: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              intent: { type: "string" },
              category: { type: "string", nullable: true },
              place: { type: "string", nullable: true },
            },
          },
        },
        categories: {
          type: "array",
          items: {
            type: "object",
            properties: { id: { type: "string" }, name: { type: "string" } },
          },
        },
        places: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              zone: { type: "string" },
            },
          },
        },
      },
    },
  },
});

const itineraryResult = res("Matching posts", {
  type: "object",
  properties: {
    trajectory: { type: "array", items: { type: "object", additionalProperties: true } },
    total: { type: "integer" },
    synonymsUsed: { type: "array", items: { type: "string" } },
    data: {
      type: "array",
      items: {
        allOf: [
          ref("SearchPost"),
          {
            type: "object",
            properties: {
              timelineMatch: {
                type: "object",
                nullable: true,
                properties: {
                  visitedPlace: { type: "string" },
                  userPassageTime: { type: "string", format: "date-time" },
                  foundAtLocation: { type: "string" },
                  zone: { type: "string" },
                },
              },
            },
          },
        ],
      },
    },
    suggestions: { type: "array", items: { type: "string" } },
  },
});

export default {
  "/api/v1/posts/search": {
    get: {
      tags: ["Search"],
      summary: "Search posts",
      description:
        "Hidden posts are always excluded. `status` defaults to `active`. " +
        "Staff can search lost and found posts. Everyone else is forced to `intent=found`. " +
        "`zone`, `place` and the `lat`/`lng`/`radius` box are combined and must all match the same place. " +
        "`category` accepts an id or an exact name (case-insensitive), `color` and `brand` are exact, case-insensitive matches. " +
        "`q` is a full-text search over title and description with synonym expansion (`synonymsAdded` lists what was added). " +
        "`from`/`to` select posts whose period overlaps the range. " +
        "`sort=relevance` only works together with `q`. " +
        "`lat` and `lng` must be sent together, and `to` requires `from`.",
      security: secured,
      parameters: [
        query("q", { type: "string", maxLength: 200 }),
        query("intent", intent),
        query("category", { type: "string", maxLength: 50 }),
        query("zone", { type: "string", maxLength: 100 }),
        query("place", { type: "string", maxLength: 100 }),
        query("color", { type: "string", maxLength: 30 }),
        query("brand", { type: "string", maxLength: 50 }),
        query("lat", { type: "number", minimum: -90, maximum: 90 }),
        query("lng", { type: "number", minimum: -180, maximum: 180 }),
        query("radius", { type: "number", minimum: 0.1, maximum: 100, default: 5 }, "Kilometres"),
        query("from", { type: "string", format: "date-time" }),
        query("to", { type: "string", format: "date-time" }),
        query("status", { type: "string", enum: Object.values(POST_STATUS), default: "active" }),
        query("sort", { type: "string", enum: ["recent", "oldest", "relevance"], default: "recent" }),
        query("page", { type: "integer", minimum: 1, default: 1 }),
        query("limit", { type: "integer", minimum: 1, maximum: 50, default: 20 }),
      ],
      responses: { 200: searchResult },
    },
  },

  "/api/v1/posts/search/autocomplete": {
    get: {
      tags: ["Search"],
      summary: "Autocomplete post titles",
      security: secured,
      parameters: [
        { ...query("q", { type: "string", minLength: 1, maxLength: 50 }), required: true },
        query("intent", intent),
        query("limit", { type: "integer", minimum: 1, maximum: 10, default: 5 }),
      ],
      responses: { 200: autocompleteResult },
    },
  },

  "/api/v1/posts/search/itinerary": {
    post: {
      tags: ["Search"],
      summary: "Find found posts along an itinerary",
      description:
        "Returns found posts located at one of the places on or after the time the owner was there. Always searches found posts, whatever the role.",
      security: secured,
      requestBody: body({
        type: "object",
        required: ["steps"],
        properties: {
          steps: {
            type: "array",
            minItems: 1,
            maxItems: 10,
            items: {
              type: "object",
              required: ["place", "time"],
              properties: {
                place: { type: "string", minLength: 1, maxLength: 100 },
                time: { type: "string", format: "date-time" },
              },
            },
          },
          category: { type: "string", maxLength: 50 },
          q: { type: "string", maxLength: 200 },
          color: { type: "string", maxLength: 30 },
          brand: { type: "string", maxLength: 50 },
          limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
        },
      }),
      responses: { 200: itineraryResult },
    },
  },
};