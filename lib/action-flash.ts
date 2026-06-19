export const ACTION_FLASH_COOKIE = "financeos_action_flash";

export type ActionFlash = {
  kind: "created" | "updated" | "deleted";
  message: string;
};

export function formatEntityLabel(entity: string) {
  return entity
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^AI /, "AI ");
}
