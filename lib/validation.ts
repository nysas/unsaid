const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
export const AVATAR_SEED_PATTERN = /^[a-z0-9_]{1,40}$/;
