import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { EventGroupsModule } from '../src/event-groups/event-groups.module';
import { EventsModule } from '../src/events/events.module';
import { RoutesModule } from '../src/routes/routes.module';
import { IndexBerlinService } from '../src/index-berlin/index-berlin.service';
import { KulturdatenService } from '../src/kulturdaten-berlin/kulturdaten.service';

/**
 * Offline stand-in for the live-scraping dynamic group services, so tests
 * never hit indexberlin.com or the Kulturdaten API.
 */
function dynamicGroupStub(groupId: string) {
  return {
    groupId,
    getEventGroup: async () => ({ id: groupId, name: groupId, events: [] }),
    getSummary: async () => ({
      id: groupId,
      name: groupId,
      eventCount: 0,
      earliestStart: '',
      latestEnd: '',
    }),
  };
}

/**
 * Create a test NestJS application with the core modules loaded.
 * Skips AuthModule (Keycloak), TypeORM, and SavedSprees — those need
 * external services. Live-scraping dynamic groups are stubbed out.
 * All @Public() endpoints work without auth guards.
 */
export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [EventGroupsModule, EventsModule, RoutesModule],
  })
    .overrideProvider(IndexBerlinService)
    .useValue(dynamicGroupStub('index-berlin-openings'))
    .overrideProvider(KulturdatenService)
    .useValue(dynamicGroupStub('kulturdaten-berlin'))
    .compile();

  const app = moduleFixture.createNestApplication();

  // Mirror the ValidationPipe from main.ts
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  await app.init();
  return app;
}
