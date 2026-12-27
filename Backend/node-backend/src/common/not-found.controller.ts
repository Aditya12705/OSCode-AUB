import { All, Controller } from '@nestjs/common';
import { AppException } from './exceptions.js';

@Controller()
export class NotFoundController {
  @All('{*path}')
  notFound(): never {
    throw new AppException(404, 'NOT_FOUND', 'Not Found');
  }
}
