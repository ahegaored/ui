import { SetMetadata } from '@nestjs/common';
import { ClassConstructor } from 'class-transformer';

export const SERIALIZE_WITH_KEY = Symbol('SERIALIZE_WITH');

export type SerializeWithMetadata = {
  classType: ClassConstructor<object>;
  paginated?: boolean;
};

export const SerializeWith = (
  classType: ClassConstructor<object>,
  options?: Omit<SerializeWithMetadata, 'classType'>,
) => SetMetadata(SERIALIZE_WITH_KEY, { classType, ...options });
