import { z } from 'zod';

export type OpenApiSchemaObject = Record<string, unknown>;

function unwrapEffects(schema: z.ZodTypeAny): z.ZodTypeAny {
  let current: z.ZodTypeAny = schema;
  while (current instanceof z.ZodEffects || current instanceof z.ZodPipeline) {
    if (current instanceof z.ZodEffects) {
      current = current._def.schema as z.ZodTypeAny;
    } else {
      current = current._def.in as z.ZodTypeAny;
    }
  }
  return current;
}

function mapZodString(schema: z.ZodString): OpenApiSchemaObject {
  const result: OpenApiSchemaObject = { type: 'string' };
  for (const check of schema._def.checks) {
    if (check.kind === 'min') {
      result['minLength'] = check.value;
    } else if (check.kind === 'max') {
      result['maxLength'] = check.value;
    } else if (check.kind === 'email') {
      result['format'] = 'email';
    } else if (check.kind === 'uuid') {
      result['format'] = 'uuid';
    } else if (check.kind === 'url') {
      result['format'] = 'uri';
    } else if (check.kind === 'regex') {
      result['pattern'] = check.regex.source;
    }
  }
  return result;
}

function mapZodNumber(schema: z.ZodNumber): OpenApiSchemaObject {
  const result: OpenApiSchemaObject = { type: 'number' };
  for (const check of schema._def.checks) {
    if (check.kind === 'int') {
      result['type'] = 'integer';
    } else if (check.kind === 'min') {
      result['minimum'] = check.value;
    } else if (check.kind === 'max') {
      result['maximum'] = check.value;
    }
  }
  return result;
}

export function zodToOpenApiSchema(inputSchema: z.ZodTypeAny): OpenApiSchemaObject {
  const schema = unwrapEffects(inputSchema);

  if (schema instanceof z.ZodOptional) {
    return zodToOpenApiSchema(schema.unwrap() as z.ZodTypeAny);
  }
  if (schema instanceof z.ZodNullable) {
    const inner = zodToOpenApiSchema(schema.unwrap() as z.ZodTypeAny);
    return { ...inner, nullable: true };
  }
  if (schema instanceof z.ZodDefault) {
    const inner = zodToOpenApiSchema(schema._def.innerType as z.ZodTypeAny);
    return { ...inner, default: schema._def.defaultValue() };
  }
  if (schema instanceof z.ZodString) {
    return mapZodString(schema);
  }
  if (schema instanceof z.ZodNumber) {
    return mapZodNumber(schema);
  }
  if (schema instanceof z.ZodBoolean) {
    return { type: 'boolean' };
  }
  if (schema instanceof z.ZodLiteral) {
    return { const: schema._def.value };
  }
  if (schema instanceof z.ZodEnum) {
    const rawValues = schema._def.values as readonly string[];
    return { type: 'string', enum: [...rawValues] };
  }
  if (schema instanceof z.ZodArray) {
    return {
      type: 'array',
      items: zodToOpenApiSchema(schema.element as z.ZodTypeAny),
    };
  }
  if (schema instanceof z.ZodRecord) {
    return {
      type: 'object',
      additionalProperties: zodToOpenApiSchema(schema.valueSchema as z.ZodTypeAny),
    };
  }
  if (schema instanceof z.ZodUnion) {
    return {
      oneOf: (schema._def.options as z.ZodTypeAny[]).map((option) => zodToOpenApiSchema(option)),
    };
  }
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, z.ZodTypeAny>;
    const properties: Record<string, OpenApiSchemaObject> = {};
    const required: string[] = [];

    for (const [key, fieldSchema] of Object.entries(shape)) {
      properties[key] = zodToOpenApiSchema(fieldSchema);
      const isOptional =
        fieldSchema instanceof z.ZodOptional || fieldSchema instanceof z.ZodDefault;
      if (!isOptional) {
        required.push(key);
      }
    }

    return {
      type: 'object',
      properties,
      ...(required.length > 0 ? { required } : {}),
    };
  }

  return { type: 'object' };
}
