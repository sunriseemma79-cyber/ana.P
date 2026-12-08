export type Role = "owner" | "manager" | "editor" | "support";
export type Permission =
  | "dashboard"
  | "products"
  | "pricing"
  | "offers"
  | "orders"
  | "customers"
  | "content"
  | "audit"
  | "users";

const MATRIX: Record<Role, Permission[]> = {
  owner: ["dashboard", "products", "pricing", "offers", "orders", "customers", "content", "audit", "users"],
  manager: ["dashboard", "products", "pricing", "offers", "orders", "customers", "content", "audit"],
  editor: ["dashboard", "products", "pricing", "offers", "content"],
  support: ["dashboard", "orders", "customers"],
};

export function can(role: Role, perm: Permission) {
  return MATRIX[role]?.includes(perm) ?? false;
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  editor: "Catalogue editor",
  support: "Customer support",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  owner: "Full access, including administrator accounts.",
  manager: "Everything except managing administrator accounts.",
  editor: "Products, prices, offers and website content.",
  support: "Orders and customers only.",
};
