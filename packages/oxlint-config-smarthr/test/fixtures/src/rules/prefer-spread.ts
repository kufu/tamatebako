const sum = (...values: number[]) => values.length
const args = [1, 2]

export const result = sum.apply(undefined, args)
