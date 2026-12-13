import { type ArgumentMetadata, ValidationPipe } from '@nestjs/common';

export class RequestValidationPipe extends ValidationPipe {
  private readonly queryValidation = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false,
  });

  constructor() {
    super({ whitelist: true, transform: true, forbidNonWhitelisted: true });
  }

  override transform(value: unknown, metadata: ArgumentMetadata) {
    return metadata.type === 'query'
      ? this.queryValidation.transform(value, metadata)
      : super.transform(value, metadata);
  }
}
