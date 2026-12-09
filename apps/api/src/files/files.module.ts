import { Global, Module } from '@nestjs/common';
import { FileStorage, fileStorageFromEnv } from './file-storage.js';

@Global()
@Module({
  providers: [{ provide: FileStorage, useFactory: () => fileStorageFromEnv() }],
  exports: [FileStorage],
})
export class FilesModule {}
