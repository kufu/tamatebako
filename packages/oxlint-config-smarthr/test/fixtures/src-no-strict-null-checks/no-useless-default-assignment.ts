// src/type-aware-defaults/no-useless-default-assignment.ts と同じ違反
export const result = [1, 2].map((value = 0) => value)
