import { ApiResponse } from '@nestjs/swagger';

type SwaggerExample = Record<string, unknown> | readonly unknown[];

export function ApiExampleResponse(
  example: SwaggerExample,
  status = 200,
  description?: string,
) {
  return ApiResponse({
    status,
    description,
    schema: {
      type: Array.isArray(example) ? 'array' : 'object',
      example,
    },
  });
}
