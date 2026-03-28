/**
 * Opaque transaction context type.
 * Use cases receive this but cannot inspect its contents.
 * Repository implementations cast it to the actual database transaction type.
 */
export type TransactionContext = { readonly __brand: 'TransactionContext' }

/**
 * Unit of Work pattern interface for transaction management.
 *
 * This port allows use cases to coordinate multiple repository operations
 * within a single transaction without depending on infrastructure details.
 *
 * @example
 * ```typescript
 * class UpdateUserUseCase {
 *   constructor(
 *     private userRepository: UserRepository,
 *     private uow: UnitOfWork,
 *     private eventBus: EventBus
 *   ) {}
 *
 *   async execute(input: UpdateUserInput) {
 *     return this.uow.transaction(async (ctx) => {
 *       const user = await this.userRepository.txFindById(ctx, input.userId)
 *       if (!user) throw new UserNotFoundError(input.userId)
 *
 *       const updated = await this.userRepository.txUpdate(ctx, input.userId, input.data)
 *       await this.eventBus.publish(createUserUpdatedEvent({ userId: updated.id }))
 *       return updated
 *     })
 *   }
 * }
 * ```
 */
export interface UnitOfWork {
  /**
   * Executes a function within a database transaction.
   * All operations inside will be committed together or rolled back on error.
   *
   * @param work - Async function receiving a TransactionContext to pass to repository tx* methods
   * @returns The result of the work function
   */
  transaction<T>(work: (ctx: TransactionContext) => Promise<T>): Promise<T>
}
