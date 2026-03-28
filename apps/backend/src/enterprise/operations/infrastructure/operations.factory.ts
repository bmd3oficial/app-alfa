import type { EventBus } from '@/shared/domain/events/event-bus'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { CancelOperationUseCase } from '../application/use-cases/cancel-operation.use-case'
import { CompleteOperationUseCase } from '../application/use-cases/complete-operation.use-case'
import { CreateOperationUseCase } from '../application/use-cases/create-operation.use-case'
import { DeleteOperationUseCase } from '../application/use-cases/delete-operation.use-case'
import { GetOperationUseCase } from '../application/use-cases/get-operation.use-case'
import { ListOperationsUseCase } from '../application/use-cases/list-operations.use-case'
import { StartOperationUseCase } from '../application/use-cases/start-operation.use-case'
import { UpdateOperationUseCase } from '../application/use-cases/update-operation.use-case'
import { DrizzleOperationRepository } from './repositories/drizzle-operation.repository'

export interface OperationsDependencies {
  repository: DrizzleOperationRepository
  useCases: {
    getOperation: GetOperationUseCase
    listOperations: ListOperationsUseCase
    createOperation: CreateOperationUseCase
    updateOperation: UpdateOperationUseCase
    startOperation: StartOperationUseCase
    completeOperation: CompleteOperationUseCase
    cancelOperation: CancelOperationUseCase
    deleteOperation: DeleteOperationUseCase
  }
}

export function createOperationsDependencies(
  db: Database,
  eventBus: EventBus
): OperationsDependencies {
  const repository = new DrizzleOperationRepository(db)
  const uow = new DrizzleUnitOfWork(db)

  return {
    repository,
    useCases: {
      getOperation: new GetOperationUseCase(repository),
      listOperations: new ListOperationsUseCase(repository),
      createOperation: new CreateOperationUseCase(repository, uow, eventBus),
      updateOperation: new UpdateOperationUseCase(repository, uow, eventBus),
      startOperation: new StartOperationUseCase(repository, uow, eventBus),
      completeOperation: new CompleteOperationUseCase(repository, uow, eventBus),
      cancelOperation: new CancelOperationUseCase(repository, uow, eventBus),
      deleteOperation: new DeleteOperationUseCase(repository, uow),
    },
  }
}
