const STATUS = {
  BadRequest: "400",
  Unauthorized: "401",
  Forbidden: "403",
  NotFound: "404",
  Conflict: "409",
  Validation: "422",
};

export const query = (name, schema, description) => ({
  name,
  in: "query",
  schema,
  ...(description && { description }),
});

export const pathId = (name) => ({
  name,
  in: "path",
  required: true,
  schema: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
});

export const pageParams = (max = 50) => [
  query("page", { type: "integer", minimum: 1 }),
  query("limit", { type: "integer", minimum: 1, maximum: max }),
];

export const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

const json = (schema) => ({ "application/json": { schema } });

export const body = (schema) => ({ required: true, content: json(schema) });

export const res = (description, schema) => ({
  description,
  content: json(schema),
});

export const secured = [{ bearerAuth: [] }];

// errors("BadRequest", "Unauthorized") -> { 400: {$ref}, 401: {$ref} }
export const errors = (...names) =>
  Object.fromEntries(
    names.map((n) => [STATUS[n], { $ref: `#/components/responses/${n}` }]),
  );

export const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
};