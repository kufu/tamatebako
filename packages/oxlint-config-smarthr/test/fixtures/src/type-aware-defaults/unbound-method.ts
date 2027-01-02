class Counter {
  count = 0

  increment() {
    this.count += 1
  }
}

export const { increment } = new Counter()
