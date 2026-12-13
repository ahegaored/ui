import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { plainToInstance } from 'class-transformer';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import {
  SERIALIZE_WITH_KEY,
  type SerializeWithMetadata,
} from '../decorators/serialize-with.decorator';

const TRANSFORM_OPTIONS = {
  excludeExtraneousValues: true,
  enableCircularCheck: true,
} as const;

@Injectable()
export class SerializationInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const metadata = this.reflector.get<SerializeWithMetadata | undefined>(
      SERIALIZE_WITH_KEY,
      context.getHandler(),
    );

    return next.handle().pipe(
      map((data) => {
        if (!metadata || data === null || data === undefined) return data;

        const { classType, paginated } = metadata;
        if (paginated) {
          const page = data as { data?: unknown[] };
          return {
            ...data,
            data: plainToInstance(
              classType,
              page.data ?? [],
              TRANSFORM_OPTIONS,
            ),
          };
        }
        return plainToInstance(classType, data, TRANSFORM_OPTIONS);
      }),
    );
  }
}
