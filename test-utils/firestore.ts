export class FirestoreTimestamp {
  readonly #seconds: number;
  readonly #nanoseconds: number;

  constructor(seconds: number, nanoseconds: number) {
    this.#seconds = seconds;
    this.#nanoseconds = nanoseconds;
  }

  get seconds(): number {
    return this.#seconds;
  }

  get nanoseconds(): number {
    return this.#nanoseconds;
  }

  static fromDate(date: Date): FirestoreTimestamp {
    const millis = date.getTime();

    return new FirestoreTimestamp(
      Math.floor(millis / 1000),
      (millis % 1000) * 1_000_000,
    );
  }
}
