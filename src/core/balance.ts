// One integer unit per account. A zero residual is required for every account,
// even if two errors would cancel in an aggregate total.
export class Balance {
  readonly #net = new Map<string, number>()
  #valid = true

  post(account: string, amount: number): void {
    const sum = (this.#net.get(account) ?? 0) + amount
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(sum)) this.#valid = false
    if (sum) this.#net.set(account, sum)
    else this.#net.delete(account)
  }

  balanced(): boolean {
    return this.#valid && this.#net.size === 0
  }
}
