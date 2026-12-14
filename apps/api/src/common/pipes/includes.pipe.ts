import { ForbiddenException, Injectable, PipeTransform } from '@nestjs/common';

interface RelationOptions {
  allowed: readonly string[];
  blocked?: readonly string[];
}

@Injectable()
export class IncludesPipe
  implements PipeTransform<string | string[], Record<string, object>>
{
  constructor(private readonly options: RelationOptions) {}

  transform(value: string | string[]): Record<string, object> {
    if (!value) return {};

    const values = Array.isArray(value) ? value : [value];
    const parsedValue = values
      .flatMap((item) => item.split(','))
      .map((item) => item.trim())
      .filter(Boolean);
    const result: Record<string, any> = {};

    parsedValue.forEach((key) => {
      const keys = key.split('.');

      if (!this.isAllowed(keys)) {
        throw new ForbiddenException(`The relation '${key}' is not allowed.`);
      }

      if (this.isBlocked(key)) {
        throw new ForbiddenException(`The relation '${key}' is blocked.`);
      }

      this.buildResultObject(keys, result);
    });

    return result;
  }

  private isAllowed(keys: string[]): boolean {
    const key = keys.join('.');

    if (this.options.allowed.includes(key)) {
      return true;
    }

    return this.options.allowed.some((allowedKey) =>
      allowedKey.startsWith(`${key}.`),
    );
  }

  private isBlocked(key: string): boolean {
    return (this.options.blocked ?? []).some(
      (blockedKey) => key === blockedKey || key.startsWith(`${blockedKey}.`),
    );
  }

  private buildResultObject(
    keys: string[],
    result: Record<string, any>,
    path: string[] = [],
  ) {
    let currentLevel = result;

    keys.forEach((segment, index) => {
      path.push(segment);

      if (!currentLevel[segment] || typeof currentLevel[segment] !== 'object') {
        currentLevel[segment] = { with: {} };
      }

      if (index < keys.length - 1) {
        if (!currentLevel[segment].with) {
          currentLevel[segment].with = {};
        }
        currentLevel = currentLevel[segment].with;
      }
    });
  }
}
